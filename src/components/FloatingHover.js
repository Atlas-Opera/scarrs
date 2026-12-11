"use client";

import { useEffect } from "react";

// Home page hover effect: the image under the mouse leans slightly toward the
// cursor (up to MAX px) while the CSS grows it a little. Renders nothing; it
// only sets --mx / --my on the hovered image's frame. Skipped on touch screens
// and for visitors who prefer reduced motion.
const MAX = 8;

export function FloatingHover({ stageId }) {
  useEffect(() => {
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stage = document.getElementById(stageId);
    if (!canHover || reduced || !stage) return;

    let frame = 0;
    const move = (e) => {
      const target = e.target.closest("figure");
      const el = target?.querySelector("[data-hover-frame]");
      if (!el) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        // -1…1 from the image centre, then scaled to at most MAX px.
        const x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
        const y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
        el.style.setProperty("--mx", `${(x * MAX).toFixed(1)}px`);
        el.style.setProperty("--my", `${(y * MAX).toFixed(1)}px`);
      });
    };
    const leave = (e) => {
      const el = e.target.closest?.("figure")?.querySelector("[data-hover-frame]");
      if (!el) return;
      el.style.removeProperty("--mx");
      el.style.removeProperty("--my");
    };

    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerout", leave);
    return () => {
      cancelAnimationFrame(frame);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerout", leave);
    };
  }, [stageId]);

  return null;
}
