"use client";

import { useEffect, useRef, useState } from "react";
import { FILE_ACCEPT, fileProblem } from "@/lib/formFiles";

// Must match HONEYPOT in src/app/api/forms/submit/route.js.
const HONEYPOT = "hp_x7_field";

// Renders a contact form defined in Sanity and posts it to /api/forms/submit.
// Look follows Figma frame 24: small title, light-bordered fields with the
// label as placeholder, navy submit button.
export function ContactForm({ form }) {
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [error, setError] = useState(null);
  // When the form appeared: submissions faster than a person could type are dropped (see the submit route).
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = Date.now();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus("sending");
    setError(null);
    const data = new FormData(e.currentTarget);
    // Sent as multipart form data so file uploads (e.g. resumes) go with it.
    const payload = new FormData();
    const answers = {};
    for (const field of form.fields || []) {
      if (field.type === "file") {
        const file = data.get(field._key);
        if (file && file.size) {
          const problem = fileProblem(file, field.label);
          if (problem) {
            setError(problem);
            setStatus("error");
            return;
          }
          payload.append(`file:${field._key}`, file);
        }
        continue;
      }
      answers[field._key] = field.type === "checkbox" ? data.get(field._key) === "on" : data.get(field._key) || "";
    }
    payload.append("formId", form._id);
    payload.append("answers", JSON.stringify(answers));
    payload.append(HONEYPOT, data.get(HONEYPOT) || "");
    payload.append("elapsed", String(shownAt.current ? Date.now() - shownAt.current : 0));
    payload.append("pageUrl", window.location.pathname);
    try {
      const res = await fetch("/api/forms/submit", { method: "POST", body: payload });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Something went wrong");
      setStatus("sent");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <p role="status" className="type-body">
        {form.successMessage || "Thanks! We'll get back to you soon."}
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="relative flex flex-col gap-4">
      {form.title && <h3 className="text-fine tracking-[0.04em]">{form.title}</h3>}
      {/* Honeypot: hidden from people (and screen readers), bots fill it in. The
          name is one browsers won't autofill, so real visitors never trip it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Leave this empty <input type="text" name={HONEYPOT} tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {/* items-end: fields with a label above (dates, dropdowns) line up with plain boxes beside them. */}
      <div className="grid grid-cols-2 items-end gap-3">
        {(form.fields || []).map((field) => (
          <div key={field._key} className={field.width === "half" ? "col-span-2 sm:col-span-1" : "col-span-2"}>
            <Field field={field} />
          </div>
        ))}
      </div>
      <button type="submit" disabled={status === "sending"} className="btn-navy self-start">
        {status === "sending" ? "Sending" : form.submitLabel || "Send"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}

const inputTypes = { email: "email", phone: "tel", number: "number", date: "date", text: "text", url: "url" };
const autoComplete = { email: "email", phone: "tel", url: "url" };
const inputClass =
  "w-full border border-line bg-paper px-3 py-2 text-base tracking-[0.04em] placeholder:text-muted focus:border-ink focus:outline-none";
// Dropdowns: our own arrow, 14px in from the edge, with room so text never runs under it.
const selectClass =
  "cursor-pointer appearance-none rounded-none bg-[length:12px_8px] bg-[right_14px_center] bg-no-repeat pr-10";
const selectArrow = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='black' stroke-width='1.5'/%3E%3C/svg%3E\")",
};

function Field({ field }) {
  const id = `f-${field._key}`;
  const placeholder = `${field.label}${field.required ? " *" : ""}`;
  const helpId = field.help ? `${id}-help` : undefined;
  const common = { id, name: field._key, required: field.required, className: inputClass, "aria-describedby": helpId };
  const help = field.help ? (
    <p id={helpId} className="text-fine text-muted">
      {field.help}
    </p>
  ) : null;

  if (field.type === "checkbox") {
    return (
      <label htmlFor={id} className="flex items-center gap-2 text-base">
        <input type="checkbox" id={id} name={field._key} required={field.required} />
        {placeholder}
      </label>
    );
  }

  // Dates, dropdowns and file uploads can't show a placeholder, so they get a visible label.
  const visibleLabel = ["date", "select", "file"].includes(field.type);
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className={visibleLabel ? "text-sm text-muted" : "sr-only"}>
        {placeholder}
      </label>
      {field.type === "file" ? (
        <input
          type="file"
          accept={FILE_ACCEPT}
          {...common}
          className={`${inputClass} cursor-pointer text-sm file:mr-3 file:cursor-pointer file:border-0 file:bg-navy file:px-3 file:py-1 file:text-xs file:font-semibold file:tracking-[0.06em] file:text-paper file:uppercase`}
        />
      ) : field.type === "textarea" ? (
        <textarea rows={5} maxLength={5000} placeholder={placeholder} {...common} />
      ) : field.type === "select" ? (
        <select defaultValue="" {...common} className={`${inputClass} ${selectClass}`} style={selectArrow}>
          <option value="" disabled>
            Select
          </option>
          {(field.options || []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={inputTypes[field.type] || "text"}
          autoComplete={autoComplete[field.type]}
          maxLength={500}
          placeholder={visibleLabel ? undefined : placeholder}
          {...common}
        />
      )}
      {help}
    </div>
  );
}
