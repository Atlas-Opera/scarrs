import { defineArrayMember, defineField, defineType } from "sanity";
import { urlString } from "../objects/links";

export const homePage = defineType({
  name: "homePage",
  title: "Home page",
  type: "document",
  fields: [
    defineField({
      name: "floatingImages",
      title: "Floating images",
      description:
        "Images that float around the logo. Each can link somewhere or stand alone. They spread out to fill the page: up to 10 show on desktop and 8 on phones, in this order.",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "floatingImage",
          fields: [
            defineField({ name: "image", type: "image", options: { hotspot: true }, validation: (r) => r.required() }),
            defineField({ name: "alt", title: "Alt text", type: "string", validation: (r) => r.required().warning() }),
            defineField({ name: "caption", type: "string", description: "Appears under the image on hover." }),
            defineField({
              name: "size",
              type: "string",
              initialValue: "auto",
              description:
                "Auto mixes sizes so the page doesn't look uniform. Bigger images bleed off the screen edge; none ever cover the logo.",
              options: {
                list: [
                  { title: "Auto", value: "auto" },
                  { title: "Small", value: "small" },
                  { title: "Medium", value: "medium" },
                  { title: "Large", value: "large" },
                  { title: "Extra large", value: "xl" },
                ],
                layout: "radio",
                direction: "horizontal",
              },
            }),
            defineField({
              name: "offsetX",
              title: "Move left / right",
              type: "number",
              initialValue: 0,
              description:
                "Desktop only. Fine-tune the position: -50 to 50 (% of its space). Negative moves left, positive moves right. Images never move onto the logo.",
              validation: (r) => r.min(-50).max(50).integer(),
            }),
            defineField({
              name: "offsetY",
              title: "Move up / down",
              type: "number",
              initialValue: 0,
              description: "Desktop only. -50 to 50. Negative moves up, positive moves down. Nothing goes behind the Order / Menu buttons.",
              validation: (r) => r.min(-50).max(50).integer(),
            }),
            urlString("link", "Links to"),
            defineField({
              name: "newTab",
              title: "Open in a new tab",
              type: "boolean",
              initialValue: false,
              hidden: ({ parent }) => !parent?.link,
            }),
          ],
          preview: {
            select: { title: "caption", alt: "alt", subtitle: "link", media: "image" },
            prepare: ({ title, alt, subtitle, media }) => ({ title: title || alt || "Image", subtitle, media }),
          },
        }),
      ],
    }),
    defineField({
      name: "seoDescription",
      title: "SEO description",
      type: "text",
      rows: 3,
      description: "Leave empty to use the description from Site settings.",
    }),
  ],
  preview: { prepare: () => ({ title: "Home page" }) },
});
