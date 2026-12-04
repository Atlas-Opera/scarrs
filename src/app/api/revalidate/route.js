import { revalidateTag } from "next/cache";
import { parseBody } from "next-sanity/webhook";

// Which cached data each document type affects.
const TAGS = {
  product: ["products"],
  productCategory: ["productCategory", "products"],
  contactForm: ["page"], // forms are embedded in page bodies
};

// Sanity webhook target: refreshes cached pages when content is published.
// In Sanity (API -> Webhooks) set the URL to /api/revalidate, the projection
// to {_type}, and the same secret as SANITY_REVALIDATE_SECRET.
export async function POST(request) {
  try {
    const { isValidSignature, body } = await parseBody(request, process.env.SANITY_REVALIDATE_SECRET, true);
    if (!isValidSignature) return new Response("Invalid signature", { status: 401 });
    if (!body?._type) return new Response("Missing _type", { status: 400 });

    const tags = TAGS[body._type] || [body._type];
    tags.forEach((tag) => revalidateTag(tag, "max"));
    return Response.json({ revalidated: tags });
  } catch (err) {
    console.error(err);
    return new Response("Revalidation failed", { status: 500 });
  }
}
