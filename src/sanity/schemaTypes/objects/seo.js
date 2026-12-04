import { defineField } from "sanity";

// SEO fields shared by pages. Empty fields fall back to Site settings.
export const seoFields = [
  defineField({
    name: "seoDescription",
    title: "SEO description",
    type: "text",
    rows: 3,
    group: "seo",
    description: "Leave empty to use the description from Site settings.",
    validation: (r) => r.max(200).warning("Search engines cut descriptions around 160 characters."),
  }),
  defineField({
    name: "seoImage",
    title: "SEO image",
    type: "image",
    group: "seo",
    description: "Shown when the page is shared. Leave empty to use the backup image from Site settings.",
  }),
];

export const seoGroup = { name: "seo", title: "SEO" };
