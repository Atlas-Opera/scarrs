"use client";

import { Children, useState } from "react";

// Shows one store location at a time with ‹ • › controls (from the design).
// Each child is one location's address block, rendered on the server.
export function LocationSwitcher({ children }) {
  const items = Children.toArray(children);
  const [index, setIndex] = useState(0);
  if (!items.length) return null;
  const go = (step) => setIndex((i) => (i + step + items.length) % items.length);

  return (
    <div className="flex flex-col gap-4">
      {items.length > 1 && (
        <div className="flex items-center gap-1 text-lg leading-none" role="group" aria-label="Locations">
          <button type="button" onClick={() => go(-1)} aria-label="Previous location" className="px-1">
            ‹
          </button>
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Location ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              className={`px-0.5 ${i === index ? "" : "opacity-30"}`}
            >
              •
            </button>
          ))}
          <button type="button" onClick={() => go(1)} aria-label="Next location" className="px-1">
            ›
          </button>
        </div>
      )}
      <div aria-live="polite">{items[index]}</div>
    </div>
  );
}
