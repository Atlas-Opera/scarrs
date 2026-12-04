import { fileProblem } from "@/lib/formFiles";
import { FORM_QUERY } from "@/sanity/queries";
import { writeClient } from "@/sanity/writeClient";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const bad = (error, status = 400) => Response.json({ error }, { status });

// Receives a contact form (multipart form data, so files can come along),
// checks it against the form's fields in Sanity, uploads any files to Sanity,
// saves it as a Form submission, and emails it to the form's recipients
// (when RESEND_API_KEY is set).
export async function POST(request) {
  let data;
  try {
    data = await request.formData();
  } catch {
    return bad("Invalid request");
  }

  // Honeypot filled in: pretend it worked so bots don't retry.
  if (data.get("company")) return Response.json({ ok: true });

  const formId = data.get("formId");
  const form = typeof formId === "string" ? await writeClient.fetch(FORM_QUERY, { id: formId }) : null;
  if (!form) return bad("This form is no longer available", 404);

  let raw = {};
  try {
    raw = JSON.parse(data.get("answers") || "{}") || {};
  } catch {
    return bad("Invalid request");
  }

  // Check everything first; upload files only once the whole form is valid.
  const answers = [];
  const uploads = [];
  let replyTo;

  for (const field of form.fields || []) {
    if (field.type === "file") {
      const file = data.get(`file:${field._key}`);
      const hasFile = file && typeof file === "object" && file.size > 0;
      if (field.required && !hasFile) return bad(`Please attach "${field.label}"`);
      if (hasFile) {
        const problem = fileProblem(file, field.label);
        if (problem) return bad(problem);
        uploads.push({ field, file });
      }
      continue;
    }

    let value = raw[field._key];
    value =
      field.type === "checkbox"
        ? value === true
          ? "Yes"
          : "No"
        : String(value ?? "")
            .trim()
            .slice(0, 5000);

    const empty = field.type === "checkbox" ? value !== "Yes" : !value;
    if (field.required && empty) return bad(`Please fill in "${field.label}"`);
    if (field.type === "email" && value) {
      if (!EMAIL_RE.test(value)) return bad(`"${field.label}" doesn't look like an email address`);
      replyTo ??= value;
    }
    if (field.type === "url" && value && !/^https?:\/\/\S+\.\S+/i.test(value)) {
      return bad(`"${field.label}" should be a full link starting with https://`);
    }
    if (field.type === "select" && value && !(field.options || []).includes(value)) {
      return bad(`Please choose an option for "${field.label}"`);
    }
    answers.push({ _key: field._key, _type: "answer", label: field.label, value, ...(field.type === "url" && value ? { url: value } : {}) });
  }

  // Upload files to Sanity; the submission links to them so they open from the studio.
  for (const { field, file } of uploads) {
    try {
      const asset = await writeClient.assets.upload("file", Buffer.from(await file.arrayBuffer()), {
        filename: file.name,
        contentType: file.type || undefined,
      });
      answers.push({
        _key: field._key,
        _type: "answer",
        label: field.label,
        value: file.name,
        url: asset.url, // used in the email only, not saved
        file: { _type: "file", asset: { _type: "reference", _ref: asset._id } },
      });
    } catch (err) {
      console.error("File upload failed", err);
      return bad("Your file could not be uploaded. Please try again.", 500);
    }
  }

  // Keep the form's field order (files were added at the end).
  const order = new Map((form.fields || []).map((f, i) => [f._key, i]));
  answers.sort((a, b) => order.get(a._key) - order.get(b._key));

  const emailSent = await sendEmail({ form, answers, replyTo });

  try {
    await writeClient.create({
      _type: "formSubmission",
      form: { _type: "reference", _ref: form._id, _weak: true },
      formTitle: form.title,
      submittedAt: new Date().toISOString(),
      pageUrl: typeof data.get("pageUrl") === "string" ? data.get("pageUrl").slice(0, 300) : undefined,
      emailSent,
      answers: answers.map(({ url, ...a }) => a),
    });
  } catch (err) {
    console.error("Saving form submission failed", err);
    if (!emailSent) return bad("Could not send your message. Please try again.", 500);
  }

  return Response.json({ ok: true });
}

// Email through Resend (resend.com). Skipped when not configured; submissions
// are still saved in Sanity either way.
async function sendEmail({ form, answers, replyTo }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.FORM_FROM_EMAIL;
  const to = (form.recipients || []).filter((r) => EMAIL_RE.test(r));
  if (!apiKey || !from || !to.length) return false;

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const cell = (a) =>
    a.url ? `<a href="${esc(a.url)}">${esc(a.value)}</a>` : esc(a.value).replace(/\n/g, "<br>");
  const html = `<h2>${esc(form.title)}</h2><table cellpadding="6">${answers
    .map((a) => `<tr><td valign="top"><strong>${esc(a.label)}</strong></td><td>${cell(a)}</td></tr>`)
    .join("")}</table>`;
  const text = answers.map((a) => `${a.label}: ${a.value}${a.url ? ` (${a.url})` : ""}`).join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to,
        subject: `New ${form.title} submission`,
        html,
        text,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    });
    if (!res.ok) console.error("Resend error", res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error("Resend request failed", err);
    return false;
  }
}
