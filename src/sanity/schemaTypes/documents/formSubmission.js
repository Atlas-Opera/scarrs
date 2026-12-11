import { defineArrayMember, defineField, defineType } from "sanity";

// Saved by /api/forms/submit. Read-only in the studio.
export const formSubmission = defineType({
  name: "formSubmission",
  title: "Form submission",
  type: "document",
  readOnly: true,
  fields: [
    defineField({ name: "form", type: "reference", to: [{ type: "contactForm" }], weak: true }),
    defineField({ name: "formTitle", type: "string" }),
    defineField({ name: "submittedAt", type: "datetime" }),
    defineField({ name: "pageUrl", type: "string" }),
    defineField({ name: "emailSent", type: "boolean" }),
    defineField({
      name: "spam",
      title: "Marked as spam",
      description: "Had several links, so it wasn't emailed. Check it under Form submissions → Spam.",
      type: "boolean",
    }),
    defineField({ name: "ipHash", type: "string", hidden: true }),
    defineField({
      name: "answers",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "answer",
          fields: [
            defineField({ name: "label", type: "string" }),
            defineField({ name: "value", type: "text" }),
            defineField({ name: "file", title: "Uploaded file", type: "file" }),
          ],
          preview: { select: { title: "label", subtitle: "value" } },
        }),
      ],
    }),
  ],
  orderings: [{ title: "Newest", name: "newest", by: [{ field: "submittedAt", direction: "desc" }] }],
  preview: {
    select: { title: "formTitle", date: "submittedAt", first: "answers.0.value", spam: "spam" },
    prepare: ({ title, date, first, spam }) => ({
      title: `${spam ? "[Spam] " : ""}${title || "Form"}: ${first || ""}`,
      subtitle: date ? new Date(date).toLocaleString() : "",
    }),
  },
});
