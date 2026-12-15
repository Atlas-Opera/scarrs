"use client";

import { useEffect, useState } from "react";
import styles from "./SiteHeader.module.scss";

// White bar behind the Order Online and Menu buttons. It slides in once the
// visitor has scrolled down one full screen (100dvh), and away again near the top.
export function ScrollBar() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setShow(window.scrollY >= window.innerHeight));
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  return <div aria-hidden="true" className={styles.scrollBar} data-show={show ? "" : undefined} />;
}
