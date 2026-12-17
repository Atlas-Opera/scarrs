import { defineArrayMember, defineField, defineType } from "sanity";

// Written by the Stripe webhook after a paid checkout. Read-only in the studio.
export const order = defineType({
  name: "order",
  title: "Order",
  type: "document",
  // Everything is read-only except "Stock lowered in Toast".
  fields: [
    defineField({ name: "orderNumber", title: "Order number", type: "string" }),
    defineField({ name: "createdAt", title: "Date", type: "datetime" }),
    defineField({ name: "status", type: "string" }),
    defineField({ name: "fulfillment", type: "string", description: "pickup or shipped" }),
    defineField({ name: "customerName", type: "string" }),
    defineField({ name: "customerEmail", type: "string" }),
    defineField({ name: "customerPhone", type: "string" }),
    defineField({ name: "shippingAddress", type: "text", rows: 4 }),
    defineField({ name: "notes", type: "text", rows: 3 }),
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
            defineField({ name: "variantKey", type: "string", hidden: true }),
            defineField({ name: "variantLabel", title: "Size / option", type: "string" }),
            defineField({ name: "quantity", type: "number" }),
            // Set when this item also comes off Toast's count.
            defineField({ name: "toastItemId", type: "string", hidden: true }),
            defineField({ name: "unitPrice", title: "Unit price (USD)", type: "number" }),
          ],
          preview: {
            select: { title: "title", label: "variantLabel", qty: "quantity" },
            prepare: ({ title, label, qty }) => ({ title: `${qty} × ${title}`, subtitle: label }),
          },
        }),
      ],
    }),
    defineField({ name: "subtotal", title: "Subtotal (USD)", type: "number" }),
    defineField({ name: "discountCode", title: "Discount code", type: "string" }),
    defineField({ name: "discount", title: "Discount (USD)", type: "number" }),
    defineField({ name: "shippingCost", title: "Shipping (USD)", type: "number" }),
    defineField({ name: "tax", title: "Sales tax (USD)", type: "number" }),
    defineField({ name: "total", title: "Total (USD)", type: "number" }),
    defineField({ name: "customerEmailSent", title: "Confirmation emailed to customer", type: "boolean" }),
    defineField({ name: "storeEmailSent", title: "Notification emailed to the restaurant", type: "boolean" }),
    defineField({
      name: "toastSynced",
      title: "Stock lowered in Toast",
      description:
        "Off means Toast's count doesn't include this sale yet. The site keeps trying; if you lower the count in Toast yourself, turn this on.",
      type: "boolean",
    }),
    defineField({ name: "stripeSessionId", title: "Stripe checkout session", type: "string" }),
  ].map((field) => (field.name === "toastSynced" ? field : { ...field, readOnly: true })),
  orderings: [{ title: "Newest", name: "newest", by: [{ field: "createdAt", direction: "desc" }] }],
  preview: {
    select: {
      number: "orderNumber",
      name: "customerName",
      total: "total",
      date: "createdAt",
      fulfillment: "fulfillment",
    },
    prepare: ({ number, name, total, date, fulfillment }) => ({
      title: `${number ? `${number} · ` : ""}${name || "Customer"} · $${total ?? 0}`,
      subtitle: `${date ? new Date(date).toLocaleString() : ""} · ${fulfillment || ""}`,
    }),
  },
});
