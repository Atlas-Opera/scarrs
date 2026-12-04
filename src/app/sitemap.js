import { getPageSlugs, getProductSlugs } from "@/sanity/fetch";

// Built from cached Sanity data, so it doesn't add Sanity or function usage.
export default async function sitemap() {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const [pages, products] = await Promise.all([getPageSlugs(), getProductSlugs()]);
  return [
    { url: site, priority: 1 },
    { url: `${site}/menus` },
    { url: `${site}/shop` },
    ...pages.map((slug) => ({ url: `${site}/${slug}` })),
    ...products.map((slug) => ({ url: `${site}/shop/${slug}` })),
  ];
}
