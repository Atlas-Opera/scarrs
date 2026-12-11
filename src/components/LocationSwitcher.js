"use client";

import { Children, useState } from "react";

// Shows one store location at a time with ‹ • › controls (from the design).
// Each child is one location's address block, rendered on the server.
// All locations are stacked in the same spot, so the box is always as tall as
// the tallest one: switching never makes the menu below jump. The old one
// fades out and the new one fades in with a slight rise.
export function LocationSwitcher({ children }) {
  const items = Children.toArray(children);
  const [index, setIndex] = useState(0);
  if (!items.length) return null;
  const goTo = (next) => setIndex((next + items.length) % items.length);

  return (
    <div className="flex flex-col gap-4">
      {items.length > 1 && (
        <div className="flex items-center gap-1 text-lg leading-none" role="group" aria-label="Locations">
          <button type="button" onClick={() => goTo(index - 1)} aria-label="Previous location" className="px-1">
            ‹
          </button>
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Location ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              className={`px-0.5 transition-opacity duration-300 ${i === index ? "" : "opacity-30"}`}
            >
              •
            </button>
          ))}
          <button type="button" onClick={() => goTo(index + 1)} aria-label="Next location" className="px-1">
            ›
          </button>
        </div>
      )}
      <div aria-live="polite" className="grid">
        {items.map((item, i) => {
          const active = i === index;
          return (
            <div
              key={i}
              aria-hidden={!active}
              inert={!active}
              className="col-start-1 row-start-1 duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-reduce:transition-none"
              style={{
                opacity: active ? 1 : 0,
                translate: active ? "0 0" : "0 6px",
                visibility: active ? "visible" : "hidden",
                transitionProperty: "opacity, translate, visibility",
                transitionDelay: active ? "80ms" : "0ms",
              }}
            >
              {item}
            </div>
          );
        })}
      </div>
    </div>
  );
}
