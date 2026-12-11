import { escapeHtml as esc } from "./html";

// The email sent for a contact form submission: every answer as a row, links
// (and uploaded files) clickable. Used by /api/forms/submit and the local
// email preview (/api/dev/emails).
export function formSubmissionEmail(form, answers) {
  const cell = (a) => (a.url ? `<a href="${esc(a.url)}">${esc(a.value)}</a>` : esc(a.value).replace(/\n/g, "<br>"));
  const html = `<h2>${esc(form.title)}</h2><table cellpadding="6">${answers
    .map((a) => `<tr><td valign="top"><strong>${esc(a.label)}</strong></td><td>${cell(a)}</td></tr>`)
    .join("")}</table>`;
  const text = answers.map((a) => `${a.label}: ${a.value}${a.url ? ` (${a.url})` : ""}`).join("\n");
  return { subject: `New ${form.title} submission`, html, text };
}
