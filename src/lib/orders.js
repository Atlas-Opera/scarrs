import { escapeHtml as esc } from "./html";
import { formatPrice } from "./format";

const keyFrom = (id) => id.replace(/[^a-zA-Z0-9]/g, "").slice(-12);

// Short, readable order number shown to customers and staff, e.g. "SC-4F7K2Q9X".
export const orderNumber = (sessionId) =>
  `SC-${sessionId
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(-8)
    .toUpperCase()}`;

export function formatAddress(details) {
  if (!details) return undefined;
  const a = details.address || {};
  return [details.name, a.line1, a.line2, [a.city, a.state, a.postal_code].filter(Boolean).join(" "), a.country]
    .filter(Boolean)
    .join("\n");
}

// Turns a paid Stripe Checkout session into the Sanity documents to save:
// the order, one inventory-log entry per item, and the stock patches.
// `products` are the current product documents (for stock before/after).
// `discountCode`: the code the customer entered at checkout, if any.
export function buildOrder(session, lineItems, products, discountCode) {
  const byId = new Map(products.map((p) => [p._id, p]));
  const orderId = `order-${session.id}`;
  const createdAt = new Date(session.created * 1000).toISOString();
  const customerName = session.customer_details?.name || undefined;

  const items = lineItems.map((li) => {
    const meta = li.price?.product?.metadata || {};
    return {
      _key: keyFrom(li.id),
      _type: "orderItem",
      product: meta.productId ? { _type: "reference", _ref: meta.productId, _weak: true } : undefined,
      title: li.description,
      variantKey: meta.variantKey,
      variantLabel: meta.variantLabel,
      quantity: li.quantity,
      unitPrice: (li.price?.unit_amount ?? 0) / 100,
    };
  });

  // Stock before → after for each item (the same product can appear twice
  // with different sizes, so track per product + size).
  const running = new Map();
  const movements = [];
  const stockPatches = [];
  for (const item of items) {
    if (!item.product?._ref || !item.variantKey) continue;
    const product = byId.get(item.product._ref);
    const variant = product?.variants?.find((v) => v._key === item.variantKey);
    const k = `${item.product._ref}:${item.variantKey}`;
    const before = running.has(k) ? running.get(k) : (variant?.stock ?? null);
    const after = before == null ? null : before - item.quantity;
    running.set(k, after);

    stockPatches.push({ productId: item.product._ref, variantKey: item.variantKey, quantity: item.quantity });
    movements.push({
      _id: `stock-${keyFrom(session.id)}-${item._key}`,
      _type: "stockMovement",
      date: createdAt,
      reason: "sale",
      product: { _type: "reference", _ref: item.product._ref, _weak: true },
      productTitle: product?.title || item.title,
      variantLabel: item.variantLabel,
      change: -item.quantity,
      ...(before != null ? { stockBefore: before, stockAfter: after } : {}),
      order: { _type: "reference", _ref: orderId, _weak: true },
      orderNumber: orderNumber(session.id),
      customerName,
    });
  }

  const order = {
    _id: orderId,
    _type: "order",
    orderNumber: orderNumber(session.id),
    stripeSessionId: session.id,
    createdAt,
    status: "paid",
    fulfillment: session.metadata?.fulfillment || "pickup",
    customerName,
    customerEmail: session.customer_details?.email || undefined,
    customerPhone: session.customer_details?.phone || undefined,
    shippingAddress: formatAddress(session.collected_information?.shipping_details),
    notes: session.custom_fields?.find((f) => f.key === "notes")?.text?.value || undefined,
    subtotal: (session.amount_subtotal ?? 0) / 100,
    ...(session.total_details?.amount_discount
      ? { discount: session.total_details.amount_discount / 100, discountCode: discountCode || undefined }
      : {}),
    shippingCost: (session.total_details?.amount_shipping ?? 0) / 100,
    tax: (session.total_details?.amount_tax ?? 0) / 100,
    total: (session.amount_total ?? 0) / 100,
    items,
  };

  return { order, movements, stockPatches, stockAfter: running };
}

// ---------- Emails ----------

const row = (label, value, bold = false) =>
  `<tr><td style="padding:4px 0;color:#555">${esc(label)}</td><td style="padding:4px 0;text-align:right${bold ? ";font-weight:700" : ""}">${esc(value)}</td></tr>`;

const discountLabel = (order) => (order.discountCode ? `Discount (${order.discountCode})` : "Discount");

function itemsTable(order) {
  const lines = order.items
    .map(
      (i) =>
        `<tr><td style="padding:6px 0;border-bottom:1px solid #eee">${esc(i.quantity)} × ${esc(i.title)}</td><td style="padding:6px 0;border-bottom:1px solid #eee;text-align:right">${esc(formatPrice(i.unitPrice * i.quantity))}</td></tr>`,
    )
    .join("");
  return `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px">${lines}
    ${row("Subtotal", formatPrice(order.subtotal))}
    ${order.discount ? row(discountLabel(order), `−${formatPrice(order.discount)}`) : ""}
    ${order.shippingCost ? row("Shipping", formatPrice(order.shippingCost)) : ""}
    ${row("Sales tax", formatPrice(order.tax))}
    ${row("Total", formatPrice(order.total), true)}
  </table>`;
}

const textItems = (order) =>
  [
    ...order.items.map((i) => `${i.quantity} × ${i.title}  ${formatPrice(i.unitPrice * i.quantity)}`),
    `Subtotal ${formatPrice(order.subtotal)}`,
    ...(order.discount ? [`${discountLabel(order)} −${formatPrice(order.discount)}`] : []),
    ...(order.shippingCost ? [`Shipping ${formatPrice(order.shippingCost)}`] : []),
    `Sales tax ${formatPrice(order.tax)}`,
    `Total ${formatPrice(order.total)}`,
  ].join("\n");

const wrap = (body) =>
  `<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto;color:#111;font-size:14px;line-height:1.5">${body}</div>`;

// Sent to the customer once the payment has gone through.
export function customerEmail(order, settings) {
  const site = settings?.siteTitle || "Scarr's Pizza";
  const pickup = settings?.pickupAddress || "35 Orchard St, New York, NY 10002";
  const how =
    order.fulfillment === "shipped"
      ? `<p><strong>Shipping to:</strong><br>${esc(order.shippingAddress || "").replace(/\n/g, "<br>")}</p><p>We'll email you when it's on its way.</p>`
      : `<p><strong>Pickup at:</strong> ${esc(pickup)}<br>We'll let you know when it's ready.</p>`;
  return {
    subject: `Your ${site} order ${order.orderNumber}`,
    html: wrap(`
      <h2 style="margin:0 0 8px">Thanks for your order${order.customerName ? `, ${esc(order.customerName.split(" ")[0])}` : ""}!</h2>
      <p style="margin:0 0 16px;color:#555">Order ${esc(order.orderNumber)}</p>
      ${itemsTable(order)}
      ${how}
      <p style="color:#555">Questions? Reply to this email${settings?.storePhone ? ` or call ${esc(settings.storePhone)}` : ""}.</p>`),
    text: `Thanks for your order! Order ${order.orderNumber}\n\n${textItems(order)}\n\n${
      order.fulfillment === "shipped" ? `Shipping to:\n${order.shippingAddress || ""}` : `Pickup at: ${pickup}`
    }`,
  };
}

// Sent to the restaurant: what was bought, by whom, and stock left.
export function storeEmail(order, stockLeft, lowStock) {
  const stockLines = order.items
    .filter((i) => i.product?._ref && i.variantKey)
    .map((i) => {
      const left = stockLeft.get(`${i.product._ref}:${i.variantKey}`);
      const low = left != null && left <= lowStock;
      return `<li>${esc(i.title)}: ${left == null ? "unknown" : esc(left)} left${low ? ' <strong style="color:#b00">(low)</strong>' : ""}</li>`;
    })
    .join("");
  const how = order.fulfillment === "shipped" ? "Ship" : "Pickup";
  return {
    subject: `New order ${order.orderNumber}: ${how}, ${formatPrice(order.total)}`,
    html: wrap(`
      <h2 style="margin:0 0 8px">New ${how.toLowerCase()} order ${esc(order.orderNumber)}</h2>
      <p style="margin:0 0 16px">
        <strong>${esc(order.customerName || "Customer")}</strong><br>
        ${esc(order.customerEmail || "")}${order.customerPhone ? `<br>${esc(order.customerPhone)}` : ""}
      </p>
      ${itemsTable(order)}
      ${order.shippingAddress ? `<p><strong>Ship to:</strong><br>${esc(order.shippingAddress).replace(/\n/g, "<br>")}</p>` : ""}
      ${order.notes ? `<p><strong>Notes:</strong> ${esc(order.notes)}</p>` : ""}
      <p><strong>Stock left</strong></p><ul>${stockLines}</ul>
      <p style="color:#555">Full details are under Orders and Inventory log in the studio.</p>`),
    text: `New ${how.toLowerCase()} order ${order.orderNumber}\n${order.customerName || ""} ${order.customerEmail || ""} ${order.customerPhone || ""}\n\n${textItems(order)}${
      order.shippingAddress ? `\n\nShip to:\n${order.shippingAddress}` : ""
    }${order.notes ? `\n\nNotes: ${order.notes}` : ""}`,
  };
}
