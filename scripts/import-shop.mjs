// Imports the merch from the old BentoBox store into Sanity: categories,
// products (with photos uploaded to Sanity) and stock per size.
//
//   npm run import:shop -- --dry-run   preview what will be written
//   npm run import:shop                write it (published right away)
//   npm run import:shop -- --force     replace products that already exist
//
// Needs SANITY_API_WRITE_TOKEN (Editor token) in .env.local.
import { createClient } from "@sanity/client";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";

const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const force = args.has("--force");

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
const token = process.env.SANITY_API_WRITE_TOKEN;
if (!projectId) exit("NEXT_PUBLIC_SANITY_PROJECT_ID is missing from .env.local");
if (!token && !dryRun) exit("SANITY_API_WRITE_TOKEN is missing from .env.local (Sanity → API → Tokens → Editor)");

const data = JSON.parse(await readFile(new URL("./data/shop-old-site.json", import.meta.url), "utf8"));

const key = () => randomUUID().replace(/-/g, "").slice(0, 12);
const slugify = (s) =>
  s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 96);
const block = (text) => ({
  _type: "block",
  _key: key(),
  style: "normal",
  markDefs: [],
  children: [{ _type: "span", _key: key(), text, marks: [] }],
});
const imageLabel = (file) => (/back/i.test(file) ? "back" : /detail|deatil/i.test(file) ? "detail" : "front");

console.table(
  data.products.map((p) => ({
    product: p.title,
    price: `$${p.price}`,
    category: p.category,
    photos: p.images.length,
    stock: p.variants.map((v) => (v.label === "One size" ? v.stock : `${v.label}:${v.stock}`)).join(" "),
  })),
);
if (dryRun) {
  console.log("Dry run: nothing was written.");
  process.exit(0);
}

const client = createClient({ projectId, dataset, token, apiVersion: "2025-10-01", useCdn: false });

// Categories (Shirts, Caps). Existing ones are left as they are.
const tx = client.transaction();
for (const c of data.categories) {
  tx.createIfNotExists({
    _id: `productCategory-${c.slug}`,
    _type: "productCategory",
    title: c.title,
    slug: { _type: "slug", current: c.slug },
    orderRank: c.orderRank,
  });
}
await tx.commit();
console.log(`✓ Categories: ${data.categories.map((c) => c.title).join(", ")}`);

let created = 0;
let skipped = 0;
for (const [index, p] of data.products.entries()) {
  const slug = slugify(p.title);
  const _id = `product-${slug}`;
  const existing = await client.getDocument(_id);
  if (existing && !force) {
    console.log(`– ${p.title}: already in Sanity, skipped (use --force to replace)`);
    skipped++;
    continue;
  }

  // Photos: download from the old store, upload to Sanity. Sanity dedupes by
  // file content, so running this twice doesn't create duplicate assets.
  const images = [];
  for (const file of p.images) {
    const res = await fetch(data.imageBase + file);
    if (!res.ok) exit(`Could not download ${file} (${res.status})`);
    const asset = await client.assets.upload("image", Buffer.from(await res.arrayBuffer()), { filename: file });
    images.push({
      _type: "image",
      _key: key(),
      asset: { _type: "reference", _ref: asset._id },
      alt: `${p.title}, ${imageLabel(file)}`,
    });
  }

  await client.createOrReplace({
    _id,
    _type: "product",
    title: p.title,
    slug: { _type: "slug", current: slug },
    active: true,
    category: { _type: "reference", _ref: `productCategory-${p.category}` },
    images,
    ...(p.description?.length ? { description: p.description.map(block) } : {}),
    price: p.price,
    discount: { type: "none" },
    variants: p.variants.map((v) => ({ _type: "variant", _key: key(), label: v.label, stock: v.stock })),
    orderRank: index + 1,
  });
  console.log(`✓ ${p.title} (${images.length} photos)`);
  created++;
}

console.log(`Done: ${created} imported, ${skipped} skipped.`);

// If `npm run dev` is running, refresh it so the shop shows the new products.
try {
  await fetch(`http://localhost:${process.env.PORT || 3000}/api/dev-revalidate`, { method: "POST" });
} catch {}

function exit(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}
