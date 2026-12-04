import { defineArrayMember, defineField, defineType } from "sanity";

// Written by the Stripe webhook after a paid checkout. Read-only in the studio.
export const order = defineType({
  name: "order",
  title: "Order",
  type: "document",
  readOnly: true,
  fields: [
    defineField({ name: "stripeSessionId", type: "string" }),
    defineField({ name: "createdAt", type: "datetime" }),
    defineField({ name: "status", type: "string" }),
    defineField({ name: "fulfillment", type: "string", description: "pickup or shipped" }),
    defineField({ name: "customerName", type: "string" }),
    defineField({ name: "customerEmail", type: "string" }),
    defineField({ name: "customerPhone", type: "string" }),
    defineField({ name: "shippingAddress", type: "text", rows: 4 }),
    defineField({ name: "notes", type: "text", rows: 3 }),
    defineField({ name: "total", title: "Total (USD)", type: "number" }),
    defineField({
      name: "items",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "orderItem",
          fields: [
            defineField({ name: "product", type: "reference", to: [{ type: "product" }], weak: true }),
            defineField({ name: "title", type: "string" }),
            defineField({ name: "variantKey", type: "string" }),
            defineField({ name: "variantLabel", type: "string" }),
            defineField({ name: "quantity", type: "number" }),
            defineField({ name: "unitPrice", type: "number" }),
          ],
          preview: {
            select: { title: "title", label: "variantLabel", qty: "quantity" },
            prepare: ({ title, label, qty }) => ({ title: `${qty} × ${title}`, subtitle: label }),
          },
        }),
      ],
    }),
  ],
  orderings: [{ title: "Newest", name: "newest", by: [{ field: "createdAt", direction: "desc" }] }],
  preview: {
    select: { name: "customerName", total: "total", date: "createdAt", fulfillment: "fulfillment" },
    prepare: ({ name, total, date, fulfillment }) => ({
      title: `${name || "Customer"} · $${total ?? 0}`,
      subtitle: `${date ? new Date(date).toLocaleString() : ""} · ${fulfillment || ""}`,
    }),
  },
});
