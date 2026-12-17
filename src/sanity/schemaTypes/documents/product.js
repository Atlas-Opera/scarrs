import { defineArrayMember, defineField, defineType } from "sanity";
import { VariantInput } from "../../components/VariantInput";

const isExternal = ({ document }) => Boolean(document?.external?.enabled);

// Merch product. Will be extended once the Stripe account details are sorted.
export const product = defineType({
  name: "product",
  title: "Merch product",
  type: "document",
  groups: [
    { name: "details", title: "Details", default: true },
    { name: "inventory", title: "Price & inventory" },
  ],
  fields: [
    defineField({ name: "title", type: "string", group: "details", validation: (r) => r.required() }),
    defineField({
      name: "slug",
      type: "slug",
      group: "details",
      options: { source: "title", maxLength: 96 },
      validation: (r) => r.required(),
    }),
    defineField({ name: "active", title: "Show in shop", type: "boolean", group: "details", initialValue: true }),
    defineField({
      name: "category",
      type: "reference",
      to: [{ type: "productCategory" }],
      group: "details",
      description: "Used by the shop filters (Shirts, Caps, Other…).",
    }),
    defineField({
      name: "images",
      title: "Photos",
      type: "array",
      group: "details",
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [defineField({ name: "alt", title: "Alt text", type: "string" })],
        }),
      ],
    }),
    defineField({ name: "description", title: "Text", type: "simpleText", group: "details" }),
    defineField({
      name: "external",
      title: "Sold somewhere else",
      description:
        "For items sold by another store (e.g. the cookbook). Shows a button to that store instead of Add to cart.",
      type: "object",
      group: "details",
      options: { collapsible: true, collapsed: false },
      fields: [
        defineField({ name: "enabled", title: "Sold on an outside store", type: "boolean", initialValue: false }),
        defineField({
          name: "buttonLabel",
          title: "Button label",
          type: "string",
          initialValue: "Purchase item",
          hidden: ({ parent }) => !parent?.enabled,
        }),
        defineField({
          name: "url",
          title: "Store link",
          type: "url",
          description: "Opens in a new tab.",
          hidden: ({ parent }) => !parent?.enabled,
          validation: (r) =>
            r.custom((v, { parent }) => (parent?.enabled && !v ? "Add the link to the outside store" : true)),
        }),
      ],
    }),
    defineField({
      name: "price",
      title: "Price (USD)",
      type: "number",
      group: "inventory",
      validation: (r) =>
        r
          .positive()
          .precision(2)
          .custom((v, { document }) => (!document?.external?.enabled && v == null ? "Price is required" : true)),
    }),
    defineField({
      name: "discount",
      type: "object",
      group: "inventory",
      hidden: isExternal,
      fields: [
        defineField({
          name: "type",
          type: "string",
          initialValue: "none",
          options: {
            list: [
              { title: "No discount", value: "none" },
              { title: "Percent off", value: "percent" },
              { title: "Amount off (USD)", value: "amount" },
            ],
            layout: "radio",
            direction: "horizontal",
          },
        }),
        defineField({
          name: "value",
          title: "Discount",
          type: "number",
          hidden: ({ parent }) => !parent?.type || parent.type === "none",
          validation: (r) =>
            r
              .min(0)
              .custom((v, { parent }) => (parent?.type === "percent" && v > 100 ? "Percent can't be over 100" : true)),
        }),
      ],
    }),
    defineField({
      name: "toastSync",
      title: "Sync stock with Toast",
      description:
        "On: stock comes from Toast and can't be edited here. Off: you set the stock here, and nothing is read from or sent to Toast for this item. Turning it on replaces the stock here with Toast's count, so first take any website sales made while it was off out of Toast.",
      type: "boolean",
      group: "inventory",
      initialValue: false,
      hidden: isExternal,
    }),
    defineField({
      name: "variants",
      title: "Sizes / options and stock",
      description:
        'Each size or option with its own stock count. One-size items get a single row, e.g. "One size". Stock goes down automatically when someone buys.',
      type: "array",
      group: "inventory",
      hidden: isExternal,
      validation: (r) =>
        r.custom((v, { document }) =>
          !document?.external?.enabled && !v?.length ? "Add at least one size or option" : true,
        ),
      of: [
        defineArrayMember({
          type: "object",
          name: "variant",
          components: { input: VariantInput },
          fields: [
            defineField({ name: "label", title: "Size / option", type: "string", validation: (r) => r.required() }),
            defineField({ name: "sku", title: "SKU (optional)", type: "string" }),
            // Set by the "Syncs with Toast item" picker (VariantInput).
            defineField({ name: "toastItemId", type: "string", hidden: true }),
            // The shirt a size belongs to in Toast: if the whole shirt is sold out, so is the size.
            defineField({ name: "toastParentId", type: "string", hidden: true }),
            defineField({ name: "toastName", type: "string", hidden: true }),
            defineField({
              name: "stock",
              title: "In stock",
              type: "number",
              // Syncing with Toast: Toast holds the count, so it's changed there.
              readOnly: ({ parent, document }) => Boolean(document?.toastSync && parent?.toastItemId),
              initialValue: 0,
              validation: (r) => r.required().integer().min(0),
            }),
          ],
          preview: {
            select: { title: "label", stock: "stock", toast: "toastItemId", toastName: "toastName" },
            prepare: ({ title, stock, toast, toastName }) => ({
              title,
              subtitle: `${stock ?? 0} in stock${toast ? ` · Toast item: ${toastName || "linked"}` : " · no Toast item"}`,
            }),
          },
        }),
      ],
    }),
    defineField({
      name: "orderRank",
      title: "Sort order",
      type: "number",
      group: "details",
      description: "Lower shows first.",
    }),
  ],
  preview: {
    select: { title: "title", price: "price", media: "images.0", active: "active", external: "external.enabled", toastSync: "toastSync" },
    prepare: ({ title, price, media, active, external, toastSync }) => ({
      title,
      subtitle: [
        price != null ? `$${price}` : null,
        external ? "outside store" : null,
        active === false ? "hidden" : null,
        toastSync && !external ? "syncs with Toast" : null,
      ]
        .filter(Boolean)
        .join(" · "),
      media,
    }),
  },
});
