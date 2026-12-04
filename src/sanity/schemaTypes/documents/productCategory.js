import { defineField, defineType } from "sanity";

// Shop filters, e.g. Shirts, Caps, Other. "All" is built in.
export const productCategory = defineType({
  name: "productCategory",
  title: "Merch category",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({
      name: "slug",
      type: "slug",
      options: { source: "title", maxLength: 48 },
      validation: (r) => r.required(),
    }),
    defineField({ name: "orderRank", title: "Sort order", type: "number", description: "Lower shows first." }),
  ],
  orderings: [{ title: "Sort order", name: "rank", by: [{ field: "orderRank", direction: "asc" }] }],
});
