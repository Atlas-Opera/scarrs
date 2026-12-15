import { defineArrayMember, defineField, defineType } from "sanity";
import { urlString } from "./links";

const linkAnnotation = {
  name: "link",
  title: "Link",
  type: "object",
  fields: [
    { ...urlString("href", "URL"), validation: (r) => r.required() },
    defineField({
      name: "newTab",
      title: "Open in new tab",
      type: "boolean",
      description: "Full https:// links open in a new tab automatically.",
    }),
  ],
};

const marks = {
  decorators: [
    { title: "Bold", value: "strong" },
    { title: "Italic", value: "em" },
    { title: "Underline", value: "underline" },
  ],
  annotations: [linkAnnotation],
};

// Short formatted text: bold, italic, underline, links. No headings.
// Used for address blocks and menu item details.
export const simpleText = defineType({
  name: "simpleText",
  title: "Text",
  type: "array",
  of: [defineArrayMember({ type: "block", styles: [{ title: "Normal", value: "normal" }], lists: [], marks })],
});

// Menus intro: the same short text, plus "Logos" blocks (small partner logos
// in a row, each linking to the company). Add as many as needed, anywhere.
export const introText = defineType({
  name: "introText",
  title: "Text",
  type: "array",
  of: [
    defineArrayMember({ type: "block", styles: [{ title: "Normal", value: "normal" }], lists: [], marks }),
    defineArrayMember({
      type: "object",
      name: "logos",
      title: "Logos",
      fields: [
        defineField({
          name: "items",
          title: "Logos",
          description: "Shown small, side by side.",
          type: "array",
          validation: (r) => r.min(1),
          of: [
            defineArrayMember({
              type: "image",
              name: "logo",
              title: "Logo",
              fields: [
                defineField({
                  name: "alt",
                  title: "Company name",
                  description: 'Read out by screen readers, e.g. "Caputo Brothers Creamery".',
                  type: "string",
                  validation: (r) => r.required(),
                }),
                defineField({
                  name: "url",
                  title: "Link",
                  description: "The company's website. Opens in a new tab.",
                  type: "url",
                  validation: (r) => r.uri({ scheme: ["http", "https"] }),
                }),
              ],
              preview: { select: { title: "alt", subtitle: "url", media: "asset" } },
            }),
          ],
        }),
      ],
      preview: {
        select: { a: "items.0.alt", b: "items.1.alt", c: "items.2.alt", media: "items.0.asset" },
        prepare: ({ a, b, c, media }) => ({
          title: `Logos: ${[a, b, c].filter(Boolean).join(", ") || "(empty)"}`,
          media,
        }),
      },
    }),
  ],
});

// Full page body: headings, lists, links, inline images and contact forms.
export const richText = defineType({
  name: "richText",
  title: "Body",
  type: "array",
  of: [
    defineArrayMember({
      type: "block",
      styles: [
        { title: "Normal", value: "normal" },
        { title: "Heading 2", value: "h2" },
        { title: "Heading 3", value: "h3" },
        { title: "Heading 4", value: "h4" },
        { title: "Quote", value: "blockquote" },
      ],
      marks,
    }),
    defineArrayMember({
      type: "image",
      title: "Image",
      options: { hotspot: true },
      fields: [
        defineField({ name: "alt", title: "Alt text", type: "string" }),
        defineField({ name: "caption", type: "string" }),
      ],
    }),
    defineArrayMember({
      type: "object",
      name: "formEmbed",
      title: "Contact form",
      fields: [
        defineField({
          name: "form",
          type: "reference",
          to: [{ type: "contactForm" }],
          validation: (r) => r.required(),
        }),
      ],
      preview: {
        select: { title: "form.title" },
        prepare: ({ title }) => ({ title: `Form: ${title || "(none)"}` }),
      },
    }),
  ],
});
