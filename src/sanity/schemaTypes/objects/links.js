import { defineField, defineType } from "sanity";

// URL as a plain string so relative paths like "/contact" work.
// Links starting with http(s) open in a new tab automatically.
export const urlString = (name = "url", title = "Link") =>
  defineField({
    name,
    title,
    type: "string",
    description: 'Page on this site like "/contact", or a full address like "https://…" (opens in a new tab).',
    validation: (r) =>
      r.custom((v) =>
        !v || /^(\/|#|https?:\/\/|mailto:|tel:)/.test(v) ? true : 'Start with "/", "#", "https://", "mailto:" or "tel:"',
      ),
  });

export const menuLink = defineType({
  name: "menuLink",
  title: "Menu link",
  type: "object",
  fields: [
    defineField({ name: "title", title: "Page title", type: "string", validation: (r) => r.required() }),
    { ...urlString("url", "Page URL"), validation: (r) => r.required() },
  ],
  preview: { select: { title: "title", subtitle: "url" } },
});
