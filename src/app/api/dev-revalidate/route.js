import { revalidateTag } from "next/cache";

// Local development only: clears every Sanity cache tag so the next page load
// shows what was just published. Called by the dev listener
// (src/sanity/devListener.js). On the live site the Sanity webhook uses
// /api/revalidate instead, and this route returns 404.
const TAGS = ["siteSettings", "homePage", "menuPage", "page", "pressItem", "products", "productCategory"];

export async function POST() {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });
  // expire: 0 → the next request fetches fresh data instead of serving stale.
  TAGS.forEach((tag) => revalidateTag(tag, { expire: 0 }));
  return Response.json({ revalidated: TAGS });
}
