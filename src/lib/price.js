// Defaults when Site settings leave these empty.
export const DEFAULT_SHIPPING_RATE = 9.99;
export const DEFAULT_SALES_TAX_RATE = 8.875; // New York City, %

// Tax on an amount, rounded to the cent (matches what Stripe charges).
export function taxOn(amount, ratePercent) {
  return Math.round(amount * ratePercent) / 100;
}

// Price after discount. Shared by the shop pages and the checkout API so the
// price shown is always the price charged.
export function salePrice(product) {
  const price = product?.price ?? 0;
  const { type, value } = product?.discount || {};
  if (!value || !type || type === "none") return price;
  const discounted = type === "percent" ? price * (1 - value / 100) : price - value;
  return Math.max(0, Math.round(discounted * 100) / 100);
}

export function isDiscounted(product) {
  return salePrice(product) < (product?.price ?? 0);
}
