// Global next/image loader. Sanity's image CDN resizes and converts images
// (WebP/AVIF) itself, so Vercel's Image Optimization is never used. That keeps
// image transformations off the Vercel bill entirely.
export default function sanityImageLoader({ src, width, quality }) {
  if (!src.startsWith("https://cdn.sanity.io/")) return src;

  const url = new URL(src);
  const params = url.searchParams;

  // Keep any crop ratio that was asked for (e.g. square product shots).
  const w = Number(params.get("w"));
  const h = Number(params.get("h"));
  if (w && h) params.set("h", String(Math.round((h / w) * width)));

  params.set("w", String(width));
  params.set("q", String(quality || 75));
  params.set("auto", "format");
  if (!params.has("fit")) params.set("fit", "max");
  return url.toString();
}
