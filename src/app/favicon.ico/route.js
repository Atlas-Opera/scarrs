import { getSettings } from "@/sanity/fetch";
import { urlFor } from "@/sanity/image";

// Browsers request /favicon.ico on every visit, whatever the page's <link>
// tags say. Without this route that request falls through to the [slug] page
// and 404s. It points to the Site icon from Sanity instead. Built from cached
// data, so it's served as a static file (no function run per visit).
export async function GET() {
  const settings = await getSettings();
  if (!settings?.siteIcon?.asset) return new Response(null, { status: 404 });

  const icon = urlFor(settings.siteIcon).width(32).height(32).format("png").url();
  return new Response(null, {
    status: 307,
    headers: { Location: icon, "Cache-Control": "public, max-age=86400" },
  });
}
