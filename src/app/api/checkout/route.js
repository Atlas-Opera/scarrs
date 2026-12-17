import { revalidateTag } from "next/cache";
import { DEFAULT_SALES_TAX_RATE, DEFAULT_SHIPPING_RATE, salePrice } from "@/lib/price";
import { getStripe } from "@/lib/stripe";
import { toastEnabled } from "@/lib/toast";
import { syncFromToast } from "@/lib/toastSync";
import { urlFor } from "@/sanity/image";
import { CHECKOUT_PRODUCTS_QUERY, SETTINGS_QUERY } from "@/sanity/queries";
import { writeClient } from "@/sanity/writeClient";

const MAX_LINES = 50;
const automaticTax = process.env.STRIPE_AUTOMATIC_TAX === "true";

// Stripe needs a Tax Rate object to charge sales tax. Find the one this site
// created for the current rate, or create it the first time. Cached per server.
const taxRateIds = new Map();
async function getTaxRateId(stripe, percentage) {
  if (taxRateIds.has(percentage)) return taxRateIds.get(percentage);
  const { data } = await stripe.taxRates.list({ active: true, limit: 100 });
  let rate = data.find((r) => r.metadata?.site === "scarrs" && r.percentage === percentage && !r.inclusive);
  if (!rate) {
    rate = await stripe.taxRates.create({
      display_name: "Sales tax",
      description: `NYC sales tax ${percentage}% (set in Sanity Site settings)`,
      percentage,
      inclusive: false,
      country: "US",
      state: "NY",
      jurisdiction: "New York City",
      metadata: { site: "scarrs" },
    });
  }
  taxRateIds.set(percentage, rate.id);
  return rate.id;
}

// Builds a Stripe Checkout session from the cart. Prices and stock are always
// re-read from Sanity here, so nothing the browser sends can change what is charged.
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const fulfillment = body?.fulfillment === "shipped" ? "shipped" : "pickup";
  const cart = Array.isArray(body?.items) ? body.items.slice(0, MAX_LINES) : [];
  const lines = cart
    .map((i) => ({
      productId: String(i.productId || ""),
      variantKey: String(i.variantKey || ""),
      quantity: Math.floor(Number(i.quantity)),
    }))
    .filter((i) => i.productId && i.variantKey && i.quantity > 0);

  if (lines.length === 0) return Response.json({ error: "Your cart is empty" }, { status: 400 });

  // Pick up anything just sold in the restaurant before checking stock. If
  // Toast can't be reached (or no product syncs with it), carry on with the last known counts.
  if (toastEnabled()) {
    try {
      const { changed } = await syncFromToast();
      if (changed.length) revalidateTag("products", "max");
    } catch (err) {
      console.error("Checking Toast stock failed", err);
    }
  }

  const [products, settings] = await Promise.all([
    writeClient.fetch(CHECKOUT_PRODUCTS_QUERY, { ids: [...new Set(lines.map((l) => l.productId))] }),
    writeClient.fetch(SETTINGS_QUERY),
  ]);
  const byId = new Map(products.map((p) => [p._id, p]));

  const lineItems = [];
  for (const line of lines) {
    const product = byId.get(line.productId);
    const variant = product?.variants?.find((v) => v._key === line.variantKey);
    if (!product || !variant || product.external?.enabled) {
      return Response.json({ error: "An item in your cart is no longer available" }, { status: 409 });
    }
    if ((variant.stock ?? 0) < line.quantity) {
      const left = Math.max(variant.stock ?? 0, 0);
      return Response.json(
        { error: `Only ${left} left of ${product.title} (${variant.label}). Please update your cart.` },
        { status: 409 },
      );
    }
    const image = product.images?.[0];
    lineItems.push({
      quantity: line.quantity,
      price_data: {
        currency: "usd",
        unit_amount: Math.round(salePrice(product) * 100),
        product_data: {
          name: product.variants.length > 1 ? `${product.title} (${variant.label})` : product.title,
          images: image ? [urlFor(image).width(600).height(600).url()] : undefined,
          // Read back by the webhook to lower the right stock count.
          metadata: { productId: product._id, variantKey: variant._key, variantLabel: variant.label },
        },
      },
    });
  }

  const shippingEnabled = settings?.shippingEnabled ?? true;
  if (fulfillment === "shipped" && !shippingEnabled) {
    return Response.json({ error: "Shipping is not available right now" }, { status: 400 });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const pickupAddress = settings?.pickupAddress || "35 Orchard St, New York, NY 10012";
  const shippingRate = settings?.shippingFlatRate ?? DEFAULT_SHIPPING_RATE;
  const taxRatePercent = settings?.salesTaxRate ?? DEFAULT_SALES_TAX_RATE;

  try {
    const stripe = getStripe();
    // Sales tax on every item: Stripe Tax if turned on (works it out from the
    // address), otherwise the rate from Site settings.
    if (!automaticTax && taxRatePercent > 0) {
      const taxRateId = await getTaxRateId(stripe, taxRatePercent);
      lineItems.forEach((item) => (item.tax_rates = [taxRateId]));
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      success_url: `${siteUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/cart`,
      phone_number_collection: { enabled: true },
      // Discount codes are created in the Stripe dashboard; Stripe checks them.
      allow_promotion_codes: settings?.discountCodesEnabled ?? true,
      billing_address_collection: "auto",
      automatic_tax: { enabled: automaticTax },
      custom_fields: [
        {
          key: "notes",
          label: { type: "custom", custom: "Notes for the restaurant" },
          type: "text",
          optional: true,
        },
      ],
      metadata: { fulfillment },
      ...(fulfillment === "shipped"
        ? {
            shipping_address_collection: { allowed_countries: ["US"] },
            shipping_options: [
              {
                shipping_rate_data: {
                  type: "fixed_amount",
                  display_name: "Shipping",
                  fixed_amount: { amount: Math.round(shippingRate * 100), currency: "usd" },
                },
              },
            ],
          }
        : {
            custom_text: { submit: { message: `Pickup at ${pickupAddress}. We'll email you when it's ready.` } },
          }),
    });
    return Response.json({ url: session.url });
  } catch (err) {
    console.error("Stripe checkout error", err);
    return Response.json({ error: "Could not start checkout. Please try again." }, { status: 500 });
  }
}
