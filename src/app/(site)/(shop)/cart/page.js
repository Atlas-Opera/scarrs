import Link from "next/link";
import { CartView } from "@/components/CartView";
import { DEFAULT_SALES_TAX_RATE, DEFAULT_SHIPPING_RATE } from "@/lib/price";
import { PageShell } from "@/components/PageShell";
import { getSettings } from "@/sanity/fetch";

export const metadata = { title: "Cart" };

export default async function CartPage() {
  const settings = await getSettings();
  const sidebar = (
    <Link href="/shop" className="btn-box">
      All merch
    </Link>
  );
  return (
    <PageShell settings={settings} sidebar={sidebar}>
      <h1 className="type-display">Cart</h1>
      <CartView
        shippingEnabled={settings?.shippingEnabled ?? true}
        shippingRate={settings?.shippingFlatRate ?? DEFAULT_SHIPPING_RATE}
        taxRate={settings?.salesTaxRate ?? DEFAULT_SALES_TAX_RATE}
        pickupAddress={settings?.pickupAddress ?? "35 Orchard St, New York, NY 10012"}
      />
    </PageShell>
  );
}
