import { createElement } from "react";
import { defineArrayMember, defineField, defineType } from "sanity";
import { SocialIcon } from "../../../components/SocialIcon";
import { platformTitle, SOCIAL_PLATFORMS } from "../../../lib/socialPlatforms";
import { urlString } from "../objects/links";

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  groups: [
    { name: "general", title: "General", default: true },
    { name: "header", title: "Header & footer" },
    { name: "seo", title: "SEO" },
    { name: "shop", title: "Shop" },
  ],
  fields: [
    defineField({
      name: "siteTitle",
      title: "Site title",
      type: "string",
      group: "general",
      validation: (r) => r.required(),
    }),
    defineField({ name: "logo", title: "Store logo", type: "image", group: "general" }),
    defineField({
      name: "siteIcon",
      title: "Site icon",
      type: "image",
      group: "general",
      description: "Browser tab icon. Square, at least 512×512.",
    }),

    defineField({
      name: "menu",
      title: "Menu",
      type: "array",
      group: "header",
      of: [defineArrayMember({ type: "menuLink" })],
    }),
    defineField({
      name: "addresses",
      title: "Address bar",
      description: "One entry per store location.",
      type: "array",
      group: "header",
      of: [
        defineArrayMember({
          type: "object",
          name: "address",
          fields: [defineField({ name: "body", title: "Text", type: "simpleText" })],
          preview: {
            select: { body: "body" },
            prepare: ({ body }) => ({
              title: body?.[0]?.children?.map((c) => c.text).join("") || "Address",
            }),
          },
        }),
      ],
    }),
    defineField({
      name: "socialLinks",
      title: "Social links",
      description: "Shown as icons in the menu, above the phone number. Drag to reorder.",
      type: "array",
      group: "header",
      of: [
        defineArrayMember({
          type: "object",
          name: "socialLink",
          fields: [
            defineField({
              name: "platform",
              title: "Icon",
              type: "string",
              options: { list: SOCIAL_PLATFORMS },
              validation: (r) => r.required(),
            }),
            defineField({
              name: "url",
              title: "Link",
              type: "string",
              description: 'Full address, e.g. https://instagram.com/scarrspizza (or "mailto:…" for email).',
              validation: (r) =>
                r
                  .required()
                  .custom((v) =>
                    !v || /^(https?:\/\/|mailto:)/.test(v) ? true : 'Start with "https://" or "mailto:"',
                  ),
            }),
          ],
          preview: {
            select: { platform: "platform", url: "url" },
            prepare: ({ platform, url }) => ({
              title: platformTitle(platform),
              subtitle: url,
              media: createElement(SocialIcon, { platform, size: 22 }),
            }),
          },
        }),
      ],
    }),
    defineField({ name: "storePhone", title: "Store number", type: "string", group: "header" }),
    defineField({
      name: "storeEmail",
      title: "Store email",
      description: "Shown on the site, and every email the site sends (orders and forms) has replies go here.",
      type: "string",
      group: "header",
    }),
    defineField({
      name: "orderButton",
      title: "Order button",
      type: "object",
      group: "header",
      fields: [defineField({ name: "label", title: "Button label", type: "string" }), urlString("url", "Button URL")],
    }),

    defineField({
      name: "seoDescription",
      title: "SEO description",
      type: "text",
      rows: 3,
      group: "seo",
      validation: (r) => r.max(200).warning("Search engines cut descriptions around 160 characters."),
    }),
    defineField({
      name: "seoImage",
      title: "SEO backup image",
      type: "image",
      group: "seo",
      description: "Used when a page has no SEO image of its own. 1200×630 works best.",
    }),

    defineField({
      name: "pickupAddress",
      title: "Pickup address",
      type: "string",
      group: "shop",
      initialValue: "35 Orchard St, New York, NY 10012",
    }),
    defineField({
      name: "shippingEnabled",
      title: "Offer shipping",
      type: "boolean",
      group: "shop",
      initialValue: true,
    }),
    defineField({
      name: "shippingFlatRate",
      title: "Flat shipping rate (USD)",
      type: "number",
      group: "shop",
      initialValue: 9.99,
      validation: (r) => r.min(0),
    }),
    defineField({
      name: "orderEmails",
      title: "Order notification emails",
      description: "Who gets an email for each merch order. Empty = the Store email above.",
      type: "array",
      group: "shop",
      of: [defineArrayMember({ type: "string", validation: (r) => r.email() })],
    }),
    defineField({
      name: "customerEmailCopies",
      title: "Order email copies (BCC)",
      description:
        "These addresses get a hidden copy of every new order notification. Customers' own order confirmations aren't copied. Any address works, not just scarrspizza.com. Other recipients don't see them. Contact forms each have their own list, on the form.",
      type: "array",
      group: "shop",
      of: [defineArrayMember({ type: "string", validation: (r) => r.email() })],
    }),
    defineField({
      name: "lowStockThreshold",
      title: "Low stock warning at",
      description: "Order emails flag a size as low when this many or fewer are left.",
      type: "number",
      group: "shop",
      initialValue: 3,
      validation: (r) => r.min(0).integer(),
    }),
    defineField({
      name: "discountCodesEnabled",
      title: "Accept discount codes",
      description:
        'Shows an "Add promotion code" box on the checkout page. Create the codes in your Stripe dashboard (Product catalog → Coupons): percent or dollar off, expiry date, usage limit, minimum order.',
      type: "boolean",
      group: "shop",
      initialValue: true,
    }),
    defineField({
      name: "salesTaxRate",
      title: "Sales tax rate (%)",
      description: "Added to every merch order at checkout. New York City is 8.875.",
      type: "number",
      group: "shop",
      initialValue: 8.875,
      validation: (r) => r.min(0).max(20),
    }),
  ],
  preview: { prepare: () => ({ title: "Site settings" }) },
});
