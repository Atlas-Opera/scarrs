"use client";

import { useEffect, useId, useState } from "react";
import styles from "./SiteHeader.module.scss";

// "+ MENU" / "- MENU" toggle. The panel content is rendered on the server and
// passed in as children. Closes on Escape or when a link inside is clicked.
export function MenuPanel({ children }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={styles.menuButton}
      >
        {open ? "−" : "+"} Menu
      </button>
      <div
        id={panelId}
        hidden={!open}
        onClick={(e) => e.target.closest("a") && setOpen(false)}
        className={styles.panel}
      >
        {children}
      </div>
    </>
  );
}
