// Starting fields for each kind of contact form. Editors can add, remove or
// change fields after creating a form from one of these.
const f = (label, type, { required = false, width = "full", options } = {}) => ({
  _type: "formField",
  _key: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40),
  label,
  type,
  required,
  width,
  ...(options ? { options } : {}),
});

const contact = [
  f("First name", "text", { required: true, width: "half" }),
  f("Last name", "text", { required: true, width: "half" }),
  f("Email", "email", { required: true, width: "half" }),
  f("Phone", "phone", { width: "half" }),
];

export const formPresets = {
  general: {
    title: "General contact",
    fields: [...contact, f("Message", "textarea", { required: true })],
  },
  catering: {
    title: "Catering",
    fields: [
      ...contact,
      f("Event date", "date", { required: true, width: "half" }),
      f("Number of guests", "number", { required: true, width: "half" }),
      f("Pickup or delivery", "select", { required: true, options: ["Pickup", "Delivery"] }),
      f("Delivery address", "text"),
      f("Order details", "textarea", { required: true }),
    ],
  },
  privateEvents: {
    title: "Private events",
    fields: [
      ...contact,
      f("Event date", "date", { required: true, width: "half" }),
      f("Number of guests", "number", { required: true, width: "half" }),
      f("Type of event", "select", { options: ["Birthday", "Corporate", "Wedding", "Other"] }),
      f("Tell us about your event", "textarea"),
    ],
  },
  job: {
    title: "Job application",
    fields: [
      ...contact,
      f("Position", "select", { required: true, options: ["Front of house", "Kitchen", "Delivery", "Other"] }),
      f("Availability", "textarea"),
      f("Link to resume or portfolio", "text"),
      f("Why do you want to work at Scarr's?", "textarea"),
    ],
  },
};
