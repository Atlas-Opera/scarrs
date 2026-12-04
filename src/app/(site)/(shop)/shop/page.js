import { PageShell } from "@/components/PageShell";
import { ShopFilterProvider, ShopGrid, ShopSidebar } from "@/components/ShopFilter";
import { buildMetadata } from "@/lib/seo";
import { getCategories, getProducts, getSettings } from "@/sanity/fetch";

export async function generateMetadata() {
  return buildMetadata({ title: "Merch" }, await getSettings());
}

export default async function ShopPage() {
  const [products, categories, settings] = await Promise.all([getProducts(), getCategories(), getSettings()]);
  return (
    <ShopFilterProvider>
      <PageShell settings={settings} sidebar={<ShopSidebar categories={categories} />}>
        <h1 className="sr-only">Merch</h1>
        <ShopGrid products={products} />
      </PageShell>
    </ShopFilterProvider>
  );
}
