import { defineField, defineType } from "sanity";

// Press items shown on any page with "Show press grid" turned on.
export const pressItem = defineType({
  name: "pressItem",
  title: "Press",
  type: "document",
  fields: [
    defineField({ name: "title", title: "Headline", type: "string", validation: (r) => r.required() }),
    defineField({ name: "publication", type: "string" }),
    defineField({ name: "date", type: "date" }),
    defineField({ name: "image", type: "image", options: { hotspot: true } }),
    defineField({ name: "excerpt", title: "Short excerpt", type: "simpleText" }),
    defineField({ name: "url", title: "Article link", type: "url" }),
  ],
  orderings: [{ title: "Newest", name: "dateDesc", by: [{ field: "date", direction: "desc" }] }],
  preview: { select: { title: "title", subtitle: "publication", media: "image" } },
});
