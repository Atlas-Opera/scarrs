"use client";

import { useEffect, useState } from "react";
import { sidebarListClass } from "./PageShell";

// Sidebar tabs for the Menus page. The tab for the menu you're scrolled to is
// highlighted (aria-current), and clicking a tab highlights it straight away.
export function MenuTabs({ menus }) {
  const [active, setActive] = useState(menus[0]?.anchor);

  useEffect(() => {
    const sections = menus.map((m) => document.getElementById(m.anchor)).filter(Boolean);
    if (!sections.length) return;

    // A menu counts as "current" once its top passes 35% down the screen.
    const update = () => {
      const line = window.innerHeight * 0.35;
      let current = sections[0].id;
      for (const s of sections) {
        if (s.getBoundingClientRect().top <= line) current = s.id;
      }
      // At the very bottom of the page, the last menu is current.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = sections[sections.length - 1].id;
      }
      setActive(current);
    };

    let frame;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [menus]);

  return (
    <nav aria-label="Menus">
      <ul className={sidebarListClass}>
        {menus.map((menu) => (
          <li key={menu._key}>
            <a
              href={`#${menu.anchor}`}
              onClick={() => setActive(menu.anchor)}
              aria-current={active === menu.anchor ? "true" : undefined}
              className="btn-box h-full"
            >
              {menu.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
