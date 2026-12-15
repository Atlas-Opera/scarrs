import { escapeHtml as esc } from "@/lib/html";
import { formSubmissionEmail } from "@/lib/formEmail";
import { customerEmail, orderNumber, storeEmail } from "@/lib/orders";
import { connection } from "next/server";
import { writeClient } from "@/sanity/writeClient";

// Local development only: shows every email the site sends, filled with sample
// answers, exactly as the recipient gets it. Nothing is sent. Open
// http://localhost:3000/api/dev/emails. On the live site this returns 404.

const SAMPLE = {
  text: "Jordan Rivera",
  textarea: "Hi! We're planning a party for about 40 people on a Saturday evening.\nCould you send a menu and pricing?",
  email: "jordan@example.com",
  phone: "(212) 555-0142",
  url: "https://drive.google.com/file/d/example/view",
  number: "40",
  date: "2027-01-16",
};

// Short-text answers that match the field's label, so the preview reads naturally.
const LABELS = [
  [/first name/i, "Jordan"],
  [/last name/i, "Rivera"],
  [/company|organi[sz]ation/i, "Example Studio"],
  [/address 2|apt|suite/i, "Apt 4B"],
  [/address/i, "123 Example Ave"],
  [/city/i, "Brooklyn"],
  [/state/i, "NY"],
  [/zip|postal/i, "11211"],
  [/start time/i, "6:00 PM"],
  [/end time/i, "10:00 PM"],
  [/type of event|event type/i, "Birthday party"],
  [/people|guests|headcount/i, "40"],
  [/date/i, "2027-01-16"],
];
const byLabel = (label = "") => LABELS.find(([re]) => re.test(label))?.[1];

// Same shape the forms route builds: files come last, as uploads are added after the other answers.
function sampleAnswers(form) {
  const fields = form.fields || [];
  const answer = (f) => {
    if (f.type === "checkbox") return { label: f.label, value: "Yes" };
    if (f.type === "select") return { label: f.label, value: f.options?.[0] || "First option" };
    const value = byLabel(f.label) ?? SAMPLE[f.type] ?? SAMPLE.text;
    return { label: f.label, value, ...(f.type === "url" ? { url: value } : {}) };
  };
  return [
    ...fields.filter((f) => f.type !== "file").map(answer),
    ...fields
      .filter((f) => f.type === "file")
      .map((f) => ({ label: f.label, value: "resume.pdf", url: "https://cdn.sanity.io/files/example/resume.pdf" })),
  ];
}

// A sample order built from real shop products (first two with sizes).
function sampleOrder(products, fulfillment) {
  const picks = products.filter((p) => p.variants?.length).slice(0, 2);
  const items = picks.map((p, i) => {
    const v = p.variants[Math.min(1, p.variants.length - 1)];
    return {
      title: p.variants.length > 1 ? `${p.title} (${v.label})` : p.title,
      product: { _ref: p._id },
      variantKey: v._key,
      quantity: i === 0 ? 2 : 1,
      unitPrice: p.salePrice ?? p.price ?? 40,
    };
  });
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const shippingCost = fulfillment === "shipped" ? 9.99 : 0;
  // The shipped sample uses a 10%-off discount code, to show how it looks.
  const discount = fulfillment === "shipped" ? Math.round(subtotal * 10) / 100 : 0;
  const tax = Math.round((subtotal - discount + shippingCost) * 0.08875 * 100) / 100;
  const order = {
    orderNumber: orderNumber("cs_test_sample_a1b2c3d4"),
    fulfillment,
    customerName: "Jordan Rivera",
    customerEmail: "jordan@example.com",
    customerPhone: "+1 212 555 0142",
    shippingAddress:
      fulfillment === "shipped" ? "Jordan Rivera\n123 Example Ave, Apt 4B\nBrooklyn, NY 11211\nUS" : undefined,
    notes: fulfillment === "shipped" ? "Please leave it with the doorman." : undefined,
    subtotal,
    ...(discount ? { discount, discountCode: "WELCOME10" } : {}),
    shippingCost,
    tax,
    total: Math.round((subtotal - discount + shippingCost + tax) * 100) / 100,
    items,
  };
  // Stock left after the sale (the first item shown as low).
  const stockLeft = new Map(
    picks.map((p, i) => {
      const v = p.variants[Math.min(1, p.variants.length - 1)];
      return [`${p._id}:${v._key}`, i === 0 ? 2 : Math.max(0, (v.stock ?? 20) - 1)];
    }),
  );
  return { order, stockLeft };
}

const card = ({ heading, to, bcc, replyTo, subject, html, text }) => ({
  heading,
  html: `
  <section class="card">
    <h2>${esc(heading)}</h2>
    <dl>
      <dt>To</dt><dd>${esc(to || "(nobody set)")}</dd>
      ${bcc ? `<dt>BCC</dt><dd>${esc(bcc)}</dd>` : ""}
      ${replyTo ? `<dt>Reply-to</dt><dd>${esc(replyTo)}</dd>` : ""}
      <dt>Subject</dt><dd><strong>${esc(subject)}</strong></dd>
    </dl>
    <iframe srcdoc="${esc(`<!doctype html><html><body style="margin:16px">${html}</body></html>`)}" onload="this.style.height=this.contentDocument.body.scrollHeight+40+'px'"></iframe>
    <details><summary>Plain-text version</summary><pre>${esc(text)}</pre></details>
  </section>`,
});

export async function GET() {
  await connection(); // run on each request, never prerendered at build time
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });

  const { forms, settings, products } = await writeClient.fetch(`{
    "forms": *[_type == "contactForm"] | order(title asc){ title, fields, recipients, bcc },
    "settings": *[_id == "siteSettings"][0]{ siteTitle, pickupAddress, storePhone, storeEmail, orderEmails, customerEmailCopies, lowStockThreshold },
    "products": *[_type == "product"] | order(title asc){ _id, title, price, salePrice, variants[]{ _key, label, stock } }
  }`);
  const copies = (settings?.customerEmailCopies || []).join(", ");
  const storeTo = (settings?.orderEmails?.length ? settings.orderEmails : [settings?.storeEmail]).filter(Boolean);

  const cards = [];
  for (const fulfillment of ["pickup", "shipped"]) {
    const { order, stockLeft } = sampleOrder(products || [], fulfillment);
    const label = fulfillment === "shipped" ? "shipped" : "pickup";
    cards.push(
      card({
        heading: `Order confirmation to the customer (${label})`,
        to: order.customerEmail,
        replyTo: settings?.storeEmail,
        ...customerEmail(order, settings),
      }),
      card({
        heading: `New order notification to the store (${label})`,
        to: storeTo.join(", "),
        bcc: copies,
        replyTo: settings?.storeEmail,
        ...storeEmail(order, stockLeft, settings?.lowStockThreshold ?? 3),
      }),
    );
  }
  for (const form of forms || []) {
    const answers = sampleAnswers(form);
    cards.push(
      card({
        heading: `Form: ${form.title}`,
        to: (form.recipients?.length ? form.recipients : form.bcc || []).join(", "),
        bcc: (form.bcc || []).join(", "),
        replyTo: settings?.storeEmail,
        ...formSubmissionEmail(form, answers),
      }),
    );
  }

  const page = `<!doctype html><html><head><meta charset="utf-8"><title>Email previews</title>
  <style>
    body{font-family:system-ui,sans-serif;background:#f3f3f3;margin:0;padding:24px;color:#111}
    header{max-width:760px;margin:0 auto 16px} h1{font-size:20px;margin:0 0 4px} header p{margin:0;color:#555;font-size:14px}
    nav{max-width:760px;margin:0 auto 16px;display:flex;flex-wrap:wrap;gap:6px} nav a{font-size:12px;background:#fff;border:1px solid #ddd;border-radius:4px;padding:4px 8px;color:#213F80;text-decoration:none}
    .card{max-width:760px;margin:0 auto 24px;background:#fff;border:1px solid #ddd;border-radius:8px;padding:16px}
    .card h2{font-size:15px;margin:0 0 8px;color:#213F80}
    dl{display:grid;grid-template-columns:80px 1fr;gap:2px 8px;font-size:13px;margin:0 0 12px;padding-bottom:12px;border-bottom:1px solid #eee} dt{color:#777} dd{margin:0}
    iframe{width:100%;border:1px solid #eee;border-radius:4px;min-height:200px;background:#fff}
    pre{white-space:pre-wrap;font-size:12px;background:#fafafa;padding:8px;border-radius:4px} summary{font-size:13px;cursor:pointer;margin-top:8px;color:#555}
  </style></head><body>
  <header><h1>Email previews</h1><p>Every email the site sends, filled with sample answers. Forms use their current fields from Sanity, and orders use real shop products. Nothing is sent from this page. Reload after changing a form in Sanity.</p></header>
  <nav>${cards.map((c, i) => `<a href="#e${i}">${esc(c.heading)}</a>`).join("")}</nav>
  ${cards.map((c, i) => c.html.replace('<section class="card">', `<section class="card" id="e${i}">`)).join("")}
  </body></html>`;

  return new Response(page, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
