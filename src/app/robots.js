// Keeps crawlers off the studio, API and cart so they don't spend function runs.
export default function robots() {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/studio", "/api/", "/cart", "/checkout"] },
    sitemap: `${site}/sitemap.xml`,
  };
}
