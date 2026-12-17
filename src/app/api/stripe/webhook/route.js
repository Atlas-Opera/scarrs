import { revalidateTag } from "next/cache";
import { EMAIL_RE, sendEmail } from "@/lib/email";
import { buildOrder, customerEmail, storeEmail } from "@/lib/orders";
import { getStripe } from "@/lib/stripe";
import { toastEnabled } from "@/lib/toast";
import { markToastItems, pushSaleToToast } from "@/lib/toastSync";
import { writeClient } from "@/sanity/writeClient";

// Stripe calls this after a payment. In one transaction it saves the order,
// lowers stock, and writes an Inventory log entry per item. The order's _id is
// based on the Stripe session id, so if Stripe sends the same event twice the
// second one is ignored (and no emails go out twice). Then it emails the
// customer a confirmation and the restaurant a notification.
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

  const productIds = [...new Set(lineItems.map((li) => li.price?.product?.metadata?.productId).filter(Boolean))];
  const [products, settings] = await Promise.all([
    writeClient.fetch(`*[_id in $ids]{ _id, title, toastSync, variants[]{ _key, label, stock, toastItemId } }`, {
      ids: productIds,
    }),
    writeClient.fetch(
      `*[_id == "siteSettings"][0]{ siteTitle, pickupAddress, storePhone, storeEmail, orderEmails, customerEmailCopies, lowStockThreshold }`,
    ),
  ]);

  // Which discount code was used (Stripe only sends its id in the event).
  let discountCode;
  if (session.total_details?.amount_discount) {
    try {
      const full = await stripe.checkout.sessions.retrieve(session.id, {
        expand: ["discounts.promotion_code", "discounts.coupon"],
      });
      discountCode = (full.discounts || [])
        .map((d) => d.promotion_code?.code || d.coupon?.name || d.coupon?.id)
        .filter(Boolean)
        .join(", ");
    } catch (err) {
      console.error("Looking up the discount code failed", err);
    }
  }

  const { order, movements, stockPatches, stockAfter } = buildOrder(session, lineItems, products, discountCode);

  // Items whose product syncs with Toast also come off Toast's count. The order is saved as "not yet
  // lowered in Toast" first, so if Toast can't be updated the sale is never lost.
  const sellsToastItems = toastEnabled() && markToastItems(order, products);
  if (sellsToastItems) order.toastSynced = false;

  const tx = writeClient.transaction().create(order);
  for (const p of stockPatches) {
    tx.patch(p.productId, (patch) => patch.dec({ [`variants[_key=="${p.variantKey}"].stock`]: p.quantity }));
  }
  for (const m of movements) tx.create(m);

  try {
    await tx.commit();
  } catch (err) {
    // 409: this order was already saved by an earlier delivery of the event.
    if (err.statusCode === 409) return Response.json({ received: true, duplicate: true });
    console.error("Saving order failed", err);
    return new Response("Failed to save order", { status: 500 }); // Stripe will retry.
  }
  revalidateTag("products", "max");

  // Emails. The order is already saved, so a failed email never loses an order;
  // whether each one went out is recorded on the order.
  const storeTo = (settings?.orderEmails?.length ? settings.orderEmails : [settings?.storeEmail]).filter((e) =>
    EMAIL_RE.test(e || ""),
  );
  const toCustomer = customerEmail(order, settings);
  const toStore = storeEmail(order, stockAfter, settings?.lowStockThreshold ?? 3);
  const [customerSent, storeSent, toastSynced] = await Promise.all([
    order.customerEmail
      ? sendEmail({ to: order.customerEmail, replyTo: settings?.storeEmail, ...toCustomer })
      : Promise.resolve(false),
    sendEmail({ to: storeTo, bcc: settings?.customerEmailCopies, replyTo: settings?.storeEmail, ...toStore }),
    sellsToastItems
      ? pushSaleToToast(order).then(
          () => true,
          (err) => {
            console.error("Lowering Toast stock failed", err);
            return false;
          },
        )
      : Promise.resolve(null),
  ]);
  try {
    await writeClient
      .patch(order._id)
      .set({
        customerEmailSent: customerSent,
        storeEmailSent: storeSent,
        ...(toastSynced != null ? { toastSynced } : {}),
      })
      .commit();
  } catch (err) {
    console.error("Recording email status failed", err);
  }

  return Response.json({ received: true });
}
