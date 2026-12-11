import { createHash } from "node:crypto";
import { EMAIL_RE, sendEmail } from "@/lib/email";
import { formSubmissionEmail } from "@/lib/formEmail";
import { fileProblem } from "@/lib/formFiles";
import { FORM_QUERY } from "@/sanity/queries";
import { writeClient } from "@/sanity/writeClient";

const bad = (error, status = 400) => Response.json({ error }, { status });
// Looks like it worked, so bots don't learn to adapt; nothing is saved or emailed.
const fakeOk = () => Response.json({ ok: true });

// Spam protection (in order):
// 1. Honeypot: a hidden field only bots fill in → dropped.
// 2. Too fast: sent less than 3 seconds after the form appeared (or by a bot
//    posting here directly, without the form) → dropped.
// 3. Too many: more than 5 messages from one connection in 10 minutes → refused.
// 4. Spammy content (3+ links or link markup) → saved under Form submissions →
//    Spam, with no email, so a real message is never lost.
const HONEYPOT = "hp_x7_field"; // must match components/ContactForm.js
const MIN_MS = 3000;
const RATE = { count: 5, minutes: 10 };

function connectionId(request) {
  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  // Stored only as a one-way hash, never the address itself.
  return createHash("sha256")
    .update(`${ip}:${process.env.SANITY_REVALIDATE_SECRET || "scarrs"}`)
    .digest("hex")
    .slice(0, 24);
}

function looksSpammy(answers) {
  const text = answers
    .filter((a) => !a.url)
    .map((a) => a.value)
    .join("\n");
  const links = (text.match(/https?:\/\/|www\./gi) || []).length;
  return links >= 3 || /<a\s+href|\[url[=\]]/i.test(text);
}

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

  if (data.get(HONEYPOT) || data.get("company")) return fakeOk();
  if (!(Number(data.get("elapsed")) >= MIN_MS)) return fakeOk();

  const ipHash = connectionId(request);
  const since = new Date(Date.now() - RATE.minutes * 60_000).toISOString();
  const recent = await writeClient.fetch(
    `count(*[_type == "formSubmission" && ipHash == $ipHash && submittedAt > $since])`,
    { ipHash, since },
  );
  if (recent >= RATE.count) return bad("You've sent a few messages already. Please try again in a little while.", 429);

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
    }
    if (field.type === "url" && value && !/^https?:\/\/\S+\.\S+/i.test(value)) {
      return bad(`"${field.label}" should be a full link starting with https://`);
    }
    if (field.type === "select" && value && !(field.options || []).includes(value)) {
      return bad(`Please choose an option for "${field.label}"`);
    }
    answers.push({
      _key: field._key,
      _type: "answer",
      label: field.label,
      value,
      ...(field.type === "url" && value ? { url: value } : {}),
    });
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

  const spam = looksSpammy(answers);
  const emailSent = spam ? false : await sendSubmissionEmail({ form, answers });

  try {
    await writeClient.create({
      _type: "formSubmission",
      form: { _type: "reference", _ref: form._id, _weak: true },
      formTitle: form.title,
      submittedAt: new Date().toISOString(),
      pageUrl: typeof data.get("pageUrl") === "string" ? data.get("pageUrl").slice(0, 300) : undefined,
      emailSent,
      ipHash,
      ...(spam ? { spam: true } : {}),
      answers: answers.map(({ url, ...a }) => a),
    });
  } catch (err) {
    console.error("Saving form submission failed", err);
    if (!emailSent && !spam) return bad("Could not send your message. Please try again.", 500);
  }

  return Response.json({ ok: true });
}

// Email to the form's recipients, with hidden copies to Site settings → Email
// copies (through Resend; see lib/email.js). If the form has no recipients the
// copies get it directly. Submissions are saved in Sanity either way.
async function sendSubmissionEmail({ form, answers }) {
  let copies = [];
  let replyTo;
  try {
    const settings = await writeClient.fetch(`*[_id == "siteSettings"][0]{ customerEmailCopies, storeEmail }`);
    copies = settings?.customerEmailCopies || [];
    replyTo = settings?.storeEmail;
  } catch (err) {
    console.error("Loading email settings failed", err);
  }
  const recipients = form.recipients?.length ? form.recipients : copies;
  return sendEmail({ to: recipients, bcc: copies, replyTo, ...formSubmissionEmail(form, answers) });
}
