import "server-only";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export { escapeHtml } from "./html";

// Sends one email through Resend (resend.com). Returns true if Resend accepted
// it. Skipped (returns false) when RESEND_API_KEY / FORM_FROM_EMAIL aren't set
// or there are no valid recipients. On Resend's free plan (100 emails/day,
// 3,000/month) an email over the limit is refused, not queued: it returns false
// and the caller records that it wasn't sent. `bcc` gets hidden copies.
export async function sendEmail({ to, bcc, subject, html, text, replyTo }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.FORM_FROM_EMAIL;
  const recipients = (Array.isArray(to) ? to : [to]).filter((r) => EMAIL_RE.test(r || ""));
  if (!apiKey || !from || !recipients.length) return false;
  const hidden = (Array.isArray(bcc) ? bcc : [bcc]).filter((r) => EMAIL_RE.test(r || "") && !recipients.includes(r));

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: recipients,
        ...(hidden.length ? { bcc: hidden } : {}),
        subject,
        html,
        text,
        ...(replyTo && EMAIL_RE.test(replyTo) ? { reply_to: replyTo } : {}),
      }),
    });
    if (!res.ok) console.error("Resend error", res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error("Resend request failed", err);
    return false;
  }
}
