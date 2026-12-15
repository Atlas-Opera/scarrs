import { defineField, defineType } from "sanity";

// Inventory log: one entry per item sold, written by the Stripe webhook in the
// same step that lowers stock. Read-only in the studio. (Stock you change by
// hand on a product is tracked in that product's own History.)
export const stockMovement = defineType({
  name: "stockMovement",
  title: "Inventory log entry",
  type: "document",
  readOnly: true,
  fields: [
    defineField({ name: "date", type: "datetime" }),
    defineField({
      name: "reason",
      type: "string",
      options: {
        list: [
          { title: "Sale on the website", value: "sale" },
          { title: "Updated from Toast", value: "toast" },
        ],
      },
    }),
    defineField({ name: "productTitle", title: "Product", type: "string" }),
    defineField({ name: "variantLabel", title: "Size / option", type: "string" }),
    defineField({ name: "change", type: "number", description: "Negative = stock went down." }),
    defineField({ name: "stockBefore", title: "Stock before", type: "number" }),
    defineField({ name: "stockAfter", title: "Stock after", type: "number" }),
    defineField({ name: "customerName", title: "Customer", type: "string" }),
    defineField({ name: "orderNumber", title: "Order number", type: "string" }),
    defineField({ name: "order", type: "reference", to: [{ type: "order" }], weak: true }),
    defineField({ name: "product", type: "reference", to: [{ type: "product" }], weak: true }),
  ],
  orderings: [{ title: "Newest", name: "newest", by: [{ field: "date", direction: "desc" }] }],
  preview: {
    select: {
      product: "productTitle",
      variant: "variantLabel",
      change: "change",
      after: "stockAfter",
      date: "date",
      customer: "customerName",
      reason: "reason",
    },
    prepare: ({ product, variant, change, after, date, customer, reason }) => ({
      title: `${change > 0 ? "+" : ""}${change ?? 0} · ${product || "Product"}${variant ? ` (${variant})` : ""}`,
      subtitle: [
        after != null ? `${after} left` : null,
        reason === "toast" ? "from Toast" : customer,
        date ? new Date(date).toLocaleString() : null,
      ]
        .filter(Boolean)
        .join(" · "),
    }),
  },
});
