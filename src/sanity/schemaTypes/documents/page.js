import { defineArrayMember, defineField, defineType } from "sanity";
import { seoFields, seoGroup } from "../objects/seo";

export const page = defineType({
  name: "page",
  title: "Page",
  type: "document",
  groups: [{ name: "content", title: "Content", default: true }, seoGroup],
  fields: [
    defineField({ name: "title", type: "string", group: "content", validation: (r) => r.required() }),
    defineField({
      name: "slug",
      type: "slug",
      group: "content",
      options: { source: "title", maxLength: 96 },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "showPressGrid",
      title: "Show press grid instead of page layout",
      type: "boolean",
      group: "content",
      initialValue: false,
      description: "When on, this page shows the grid of Press items and hides the images and body below.",
    }),
    defineField({
      name: "subMenu",
      title: "Sub menu",
      description: "Links on this site or elsewhere. Outside links open in a new tab. The link for the current page is highlighted.",
      type: "array",
      group: "content",
      of: [defineArrayMember({ type: "menuLink" })],
    }),
    defineField({
      name: "images",
      type: "array",
      group: "content",
      hidden: ({ document }) => document?.showPressGrid,
      of: [
        defineArrayMember({
          type: "object",
          name: "placedImage",
          fields: [
            defineField({ name: "image", type: "image", options: { hotspot: true }, validation: (r) => r.required() }),
            defineField({ name: "alt", title: "Alt text", type: "string" }),
            defineField({
              name: "location",
              type: "string",
              initialValue: "top",
              options: {
                list: [
                  { title: "Top of page", value: "top" },
                  { title: "Left hand side", value: "left" },
                  { title: "Right hand side", value: "right" },
                  { title: "Bottom of page", value: "bottom" },
                ],
                layout: "dropdown",
              },
              validation: (r) => r.required(),
            }),
          ],
          preview: {
            select: { title: "alt", location: "location", media: "image" },
            prepare: ({ title, location, media }) => ({ title: title || "Image", subtitle: location, media }),
          },
        }),
      ],
    }),
    defineField({
      name: "body",
      type: "richText",
      group: "content",
      hidden: ({ document }) => document?.showPressGrid,
    }),
    ...seoFields,
  ],
  preview: { select: { title: "title", slug: "slug.current" }, prepare: ({ title, slug }) => ({ title, subtitle: `/${slug || ""}` }) },
});
