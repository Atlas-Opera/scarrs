import { revalidateTag } from "next/cache";
import { getStripe } from "@/lib/stripe";
import { writeClient } from "@/sanity/writeClient";

// Stripe calls this after a payment. It saves the order in Sanity and lowers
// stock, in one transaction. The order's _id is based on the Stripe session id,
// so if Stripe sends the same event twice the second one is ignored.
export async function POST(request) {
  const signature = request.headers.get("stripe-signature");
  const payload = await request.text();
  const stripe = getStripe();

  let event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error("Stripe webhook signature failed", err.message);
    return new Response("Invalid signature", { status: 400 });
  }

  const handled = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];
  if (!handled.includes(event.type)) return Response.json({ received: true });

  const session = event.data.object;
  if (session.payment_status !== "paid") return Response.json({ received: true, pending: true });

  const { data: lineItems } = await stripe.checkout.sessions.listLineItems(session.id, {
    limit: 100,
    expand: ["data.price.product"],
  });

  const items = lineItems.map((li) => {
    const meta = li.price?.product?.metadata || {};
    return {
      _key: li.id.slice(-12),
      _type: "orderItem",
      product: meta.productId ? { _type: "reference", _ref: meta.productId, _weak: true } : undefined,
      title: li.description,
      variantKey: meta.variantKey,
      variantLabel: meta.variantLabel,
      quantity: li.quantity,
      unitPrice: (li.price?.unit_amount ?? 0) / 100,
    };
  });

  const shipping = session.collected_information?.shipping_details;
  const notes = session.custom_fields?.find((f) => f.key === "notes")?.text?.value;

  const tx = writeClient.transaction().create({
    _id: `order-${session.id}`,
    _type: "order",
    stripeSessionId: session.id,
    createdAt: new Date(session.created * 1000).toISOString(),
    status: "paid",
    fulfillment: session.metadata?.fulfillment || "pickup",
    customerName: session.customer_details?.name,
    customerEmail: session.customer_details?.email,
    customerPhone: session.customer_details?.phone,
    shippingAddress: shipping ? formatAddress(shipping) : undefined,
    notes,
    total: (session.amount_total ?? 0) / 100,
    items,
  });

  for (const item of items) {
    if (!item.product?._ref || !item.variantKey) continue;
    tx.patch(item.product._ref, (p) => p.dec({ [`variants[_key=="${item.variantKey}"].stock`]: item.quantity }));
  }

  try {
    await tx.commit();
  } catch (err) {
    // 409: this order was already saved by an earlier delivery of the event.
    if (err.statusCode === 409) return Response.json({ received: true, duplicate: true });
    console.error("Saving order failed", err);
    return new Response("Failed to save order", { status: 500 }); // Stripe will retry.
  }

  revalidateTag("products", "max");
  return Response.json({ received: true });
}

function formatAddress({ name, address: a }) {
  return [name, a?.line1, a?.line2, [a?.city, a?.state, a?.postal_code].filter(Boolean).join(" "), a?.country]
    .filter(Boolean)
    .join("\n");
}
