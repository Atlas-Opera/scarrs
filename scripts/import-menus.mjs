// Imports the menus scraped from the old BentoBox site into Sanity's Menus page.
//
//   npm run import:menus -- --dry-run   preview what will be written
//   npm run import:menus                write it (published right away)
//   npm run import:menus -- --force     overwrite menus already entered in Sanity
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

const data = JSON.parse(await readFile(new URL("./data/menus-old-site.json", import.meta.url), "utf8"));

// ---- Portable Text helpers (matches the `simpleText` field) ----
const key = () => randomUUID().replace(/-/g, "").slice(0, 12);
const block = (text, bold = false) => ({
  _type: "block",
  _key: key(),
  style: "normal",
  markDefs: [],
  children: [{ _type: "span", _key: key(), text, marks: bold ? ["strong"] : [] }],
});
const slugify = (s) =>
  s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 96);

// Item details: description lines, then price lines in bold.
const itemDetails = (item) => [
  ...(item.description || []).map((t) => block(t)),
  ...(item.prices || []).map((t) => block(t, true)),
];

const intro = data.pageIntro.map((p) => block(p.text, p.bold));
const menus = data.menus.map((menu) => ({
  _type: "menu",
  _key: key(),
  title: menu.title,
  anchor: { _type: "slug", current: menu.anchor || slugify(menu.title) },
  intro: (menu.intro || []).map((t) => block(t)),
  sections: menu.sections.map((section) => ({
    _type: "menuSection",
    _key: key(),
    heading: section.heading,
    items: section.items.map((item) => ({
      _type: "menuItem",
      _key: key(),
      name: item.name,
      details: itemDetails(item),
    })),
  })),
  ...(menu.notes?.length ? { notes: menu.notes.map((t) => block(t)) } : {}),
}));

const summary = menus.map((m) => ({
  menu: m.title,
  link: `/menus#${m.anchor.current}`,
  sections: m.sections.length,
  items: m.sections.reduce((n, s) => n + s.items.length, 0),
}));
console.table(summary);

if (dryRun) {
  console.log("Dry run: nothing was written.");
  process.exit(0);
}

const client = createClient({ projectId, dataset, token, apiVersion: "2025-10-01", useCdn: false });

const [published, draft] = await Promise.all([
  client.getDocument("menuPage"),
  client.getDocument("drafts.menuPage"),
]);
if (published?.menus?.length && !force) {
  exit(`The Menus page already has ${published.menus.length} menu(s) in Sanity. Run with --force to replace them.`);
}

// Only intro and menus are replaced; SEO fields stay as they are.
await client
  .transaction()
  .createIfNotExists({ _id: "menuPage", _type: "menuPage" })
  .patch("menuPage", (p) => p.set({ intro, menus }))
  .commit();

console.log("✓ Menus imported and published.");
if (draft) {
  console.log(
    "! There is an unpublished draft of the Menus page in the studio. Open Menus and choose “Discard changes” to see the imported version.",
  );
}

function exit(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}
