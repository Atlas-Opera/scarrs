import { defineArrayMember, defineField, defineType } from "sanity";

// A contact form that can be dropped into any page body.
// New forms can start from a preset (Catering, Private events, General, Job).
export const contactForm = defineType({
  name: "contactForm",
  title: "Contact form",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({
      name: "formType",
      title: "Form type",
      type: "string",
      options: {
        list: [
          { title: "General contact", value: "general" },
          { title: "Catering", value: "catering" },
          { title: "Private events", value: "privateEvents" },
          { title: "Job", value: "job" },
        ],
      },
      initialValue: "general",
    }),
    defineField({
      name: "fields",
      type: "array",
      validation: (r) => r.required().min(1),
      of: [
        defineArrayMember({
          type: "object",
          name: "formField",
          fields: [
            defineField({ name: "label", type: "string", validation: (r) => r.required() }),
            defineField({
              name: "type",
              type: "string",
              initialValue: "text",
              options: {
                list: [
                  { title: "Short text", value: "text" },
                  { title: "Long text", value: "textarea" },
                  { title: "Email", value: "email" },
                  { title: "Phone", value: "phone" },
                  { title: "Link (web address)", value: "url" },
                  { title: "Number", value: "number" },
                  { title: "Date", value: "date" },
                  { title: "Dropdown", value: "select" },
                  { title: "Checkbox", value: "checkbox" },
                  { title: "File upload (PDF, Word or image, up to 4 MB)", value: "file" },
                ],
              },
              validation: (r) => r.required(),
            }),
            defineField({ name: "required", type: "boolean", initialValue: false }),
            defineField({
              name: "help",
              title: "Help text",
              type: "string",
              description: "Optional note shown under the field.",
            }),
            defineField({
              name: "width",
              type: "string",
              initialValue: "full",
              description: "Two half-width fields in a row sit side by side.",
              options: {
                list: [
                  { title: "Full width", value: "full" },
                  { title: "Half width", value: "half" },
                ],
                layout: "radio",
                direction: "horizontal",
              },
            }),
            defineField({
              name: "options",
              title: "Dropdown options",
              type: "array",
              of: [defineArrayMember({ type: "string" })],
              hidden: ({ parent }) => parent?.type !== "select",
            }),
          ],
          preview: {
            select: { title: "label", type: "type", required: "required" },
            prepare: ({ title, type, required }) => ({ title: `${title}${required ? " *" : ""}`, subtitle: type }),
          },
        }),
      ],
    }),
    defineField({
      name: "recipients",
      title: "Send submissions to",
      description: "Email addresses that get each submission. Submissions are also saved under Form submissions.",
      type: "array",
      of: [defineArrayMember({ type: "string", validation: (r) => r.email() })],
    }),
    defineField({
      name: "bcc",
      title: "Email copies (BCC)",
      description:
        "These addresses get a hidden copy of each submission to this form. Any address works, not just scarrspizza.com. Other recipients don't see them.",
      type: "array",
      of: [defineArrayMember({ type: "string", validation: (r) => r.email() })],
    }),
    defineField({ name: "submitLabel", title: "Submit button label", type: "string", initialValue: "Send" }),
    defineField({
      name: "successMessage",
      title: "Thank-you message",
      type: "text",
      rows: 2,
      initialValue: "Thanks! We'll get back to you soon.",
    }),
  ],
  preview: { select: { title: "title", subtitle: "formType" } },
});
