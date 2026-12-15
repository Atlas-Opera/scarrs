import { defineArrayMember, defineField, defineType } from "sanity";

export const menuPage = defineType({
  name: "menuPage",
  title: "Menus",
  type: "document",
  fields: [
    defineField({
      name: "intro",
      title: "Intro text",
      description: "Shown above all menus. Use + to add a Logos block (small linked logos) anywhere in it.",
      type: "introText",
    }),
    defineField({
      name: "menus",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "menu",
          fields: [
            defineField({ name: "title", title: "Menu heading", type: "string", validation: (r) => r.required() }),
            defineField({
              name: "anchor",
              title: "Link name",
              type: "slug",
              description: 'Used in the address, e.g. "drinks" for /menus#drinks.',
              options: { source: (_doc, { parent }) => parent?.title },
              validation: (r) => r.required(),
            }),
            defineField({ name: "intro", title: "Intro text", type: "simpleText" }),
            defineField({
              name: "sections",
              title: "Menu sections",
              type: "array",
              of: [
                defineArrayMember({
                  type: "object",
                  name: "menuSection",
                  fields: [
                    defineField({
                      name: "heading",
                      title: "Section heading",
                      type: "string",
                      validation: (r) => r.required(),
                    }),
                    defineField({
                      name: "items",
                      title: "Menu items",
                      type: "array",
                      of: [
                        defineArrayMember({
                          type: "object",
                          name: "menuItem",
                          fields: [
                            defineField({
                              name: "name",
                              title: "Menu item",
                              type: "string",
                              validation: (r) => r.required(),
                            }),
                            defineField({ name: "details", title: "Menu item detail", type: "simpleText" }),
                          ],
                          preview: { select: { title: "name" } },
                        }),
                      ],
                    }),
                  ],
                  preview: {
                    select: { title: "heading", items: "items" },
                    prepare: ({ title, items }) => ({ title, subtitle: `${items?.length || 0} items` }),
                  },
                }),
              ],
            }),
            defineField({
              name: "notes",
              title: "Notes",
              description: "Shown at the bottom of this menu, e.g. service charge or allergy notes.",
              type: "simpleText",
            }),
          ],
          preview: {
            select: { title: "title", anchor: "anchor.current" },
            prepare: ({ title, anchor }) => ({ title, subtitle: anchor ? `#${anchor}` : "" }),
          },
        }),
      ],
    }),
    defineField({ name: "seoDescription", title: "SEO description", type: "text", rows: 3 }),
    defineField({ name: "seoImage", title: "SEO image", type: "image" }),
  ],
  preview: { prepare: () => ({ title: "Menus" }) },
});
