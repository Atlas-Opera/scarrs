import Image from "next/image";
import { urlFor } from "@/sanity/image";
import styles from "./FloatingImages.module.scss";
import { SmartLink } from "./SmartLink";

// The home screen is a grid. The logo owns the middle cell(s). Images vary in
// size and a few bleed off the side/bottom edges, but they only ever grow away
// from the logo, so nothing can cover it. Nothing goes in the top-right corner
// or up into the Order Online / Menu strip. Everything is sized from the
// screen, so images shrink with it. The grid adapts to the number of images.
//
// Desktop/tablet (logo across the middle of row 2, top-right cell kept empty):
//   up to 7 images → 3×3   8–9 → 4×3   10–11 → 5×3
// Phone (logo across a middle row):
//   up to 6 images → 2×4   7–8 → 2×5    9–10 → 2×6
function desktopGrid(n) {
  const g =
    n <= 7 ? { cols: 3, logoCols: [2, 2] } : n <= 9 ? { cols: 4, logoCols: [2, 3] } : { cols: 5, logoCols: [2, 4] };
  return { ...g, rows: 3, logoRow: 2, blocked: [[1, g.cols]] };
}
function mobileGrid(n) {
  if (n <= 6) return { cols: 2, rows: 4, logoRow: 2, logoCols: [1, 2] };
  if (n <= 8) return { cols: 2, rows: 5, logoRow: 3, logoCols: [1, 2] };
  return { cols: 2, rows: 6, logoRow: 3, logoCols: [1, 2] };
}

// Free cells ordered so the first few are spread out: start top-left, then
// keep picking the cell farthest from everything picked so far.
function spreadSpots({ cols, rows, logoRow, logoCols, blocked = [] }) {
  const free = [];
  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= cols; c++) {
      const isLogo = r === logoRow && c >= logoCols[0] && c <= logoCols[1];
      const isBlocked = blocked.some(([br, bc]) => br === r && bc === c);
      if (!isLogo && !isBlocked) free.push([r, c]);
    }
  }
  const dist = (a, b) => Math.hypot((a[0] - b[0]) / rows, (a[1] - b[1]) / cols);
  const picked = [free.shift()];
  while (free.length) {
    let best = 0;
    let bestScore = -1;
    free.forEach((cell, i) => {
      const score = Math.min(...picked.map((p) => dist(cell, p)));
      if (score > bestScore) [best, bestScore] = [i, score];
    });
    picked.push(free.splice(best, 1)[0]);
  }
  return picked;
}

const gridVars = (g, suffix) => ({
  [`--cols${suffix}`]: g.cols,
  [`--rows${suffix}`]: g.rows,
  [`--logo-row${suffix}`]: g.logoRow,
  [`--logo-col${suffix}`]: `${g.logoCols[0]} / ${g.logoCols[1] + 1}`,
  [`--logo-span${suffix}`]: g.logoCols[1] - g.logoCols[0] + 1,
});

// Per-image size as a share of its cell. "auto" cycles through a mix so the
// page never looks uniform; editors can also pick a size per image.
const SIZES = { small: 0.7, medium: 0.9, large: 1.12, xl: 1.3 };
const AUTO_SIZES = [0.92, 0.76, 0.98, 0.82, 0.9, 0.72, 0.95, 0.85, 0.8, 0.96, 0.74, 0.88];
// How much of an image may hang off a side/bottom screen edge. Mostly none,
// so only a couple of images bleed.
const BLEED = [0, 0, 0.18, 0, 0, 0.14, 0, 0, 0.16, 0, 0, 0];
const PLACE = ["start", "center", "end"];
const TILT = [0, 4, -5, 0, 5, -3, 2, -5, 0, 3, -2, 4];

// Beside the logo (left/right), an image never reaches past 90% of its cell.
const LIMIT = 0.9;
// Above/below the logo, an image may use almost its whole row height (the
// logo has its own margin inside its cell); the rest leaves room for tilt
// and drift so a gap always remains.
const VLIMIT = 0.93;
// Negative margin that pushes an image outward: at least its bleed share, and
// at least enough to keep it `limit` away from the logo however big it is.
const push = (len, cell, bleed, limit) =>
  `calc(-1 * max(var(${len}) * ${bleed}, var(${len}) - var(${cell}) * ${limit}))`;
// Room left on the side facing the logo after that push (never negative).
const slack = (len, cell, bleed, limit) =>
  `calc(var(${cell}) * ${limit} - var(${len}) + max(var(${len}) * ${bleed}, var(${len}) - var(${cell}) * ${limit}))`;

// Where an image sits in its cell and which way it may grow, so it always
// grows away from the logo:
//  - In the logo's row (beside it): limited sideways, free up and down.
//  - In rows above/below: free sideways (it may overlap neighbouring photos,
//    never the logo row), limited up/down toward the logo.
// ox/oy are the editor's nudges (fractions of a cell). Moves toward the logo
// are limited to the clear space left, so a nudge can never reach the logo.
function placement(g, [r, c], i, bleed, suffix, ox = 0, oy = 0) {
  const out = {};
  const set = (k, v) => (out[`--${k}${suffix}`] = v);
  const nx = `calc(${ox} * var(--cw))`;
  const ny = `calc(${oy} * var(--ch))`;
  const share = (len) => `calc(-1 * var(${len}) * ${bleed})`;

  if (r === g.logoRow) {
    // Beside the logo: grow outward only, and only a few bleed off the edge.
    if (c < g.logoCols[0]) {
      (set("jx", "start"), set("ml", push("--w", "--cw", bleed, LIMIT)));
      if (ox) set("tx", `min(${nx}, ${slack("--w", "--cw", bleed, LIMIT)})`);
    } else {
      (set("jx", "end"), set("mr", push("--w", "--cw", bleed, LIMIT)));
      if (ox) set("tx", `max(${nx}, calc(-1 * ${slack("--w", "--cw", bleed, LIMIT)}))`);
    }
    // Right below the empty top-right corner (desktop): stay within its row
    // and never move up, so nothing reaches behind the Order / Menu buttons.
    const underCorner = g.blocked?.some(([br, bc]) => br === r - 1 && bc === c);
    if (underCorner) (set("ay", "end"), set("hcap", VLIMIT), oy && set("ty", `max(${ny}, 0px)`));
    else (set("ay", "center"), oy && set("ty", ny));
    return out;
  }

  // Rows above/below the logo: sideways is free, except next to the empty
  // top-right corner (desktop), which images must not spread into.
  const besideCorner = g.blocked?.some(([br, bc]) => br === r && bc === c + 1);
  if (besideCorner) {
    (set("jx", "start"), set("wcap", 1));
    if (ox) set("tx", `min(${nx}, calc(var(--cw) - var(--w)))`);
  } else {
    if (c === 1) (set("jx", "start"), bleed && set("ml", share("--w")));
    else if (c === g.cols) (set("jx", "end"), bleed && set("mr", share("--w")));
    else set("jx", PLACE[i % 3]);
    if (ox) set("tx", nx);
  }

  if (r === 1) {
    // Top row: capped to its row height. On desktop the Order / Menu buttons
    // only sit top right, so top-row images in the left part may be nudged up
    // toward the top edge; on phones (buttons across the top) they can't.
    (set("ay", "start"), set("hcap", VLIMIT));
    const canRise = suffix === "" && c <= g.cols - 2;
    const up = canRise ? "calc(12px - var(--pad-top))" : "0px";
    if (oy) set("ty", `clamp(${up}, ${ny}, calc(var(--ch) * ${VLIMIT} - var(--h)))`);
  } else if (r < g.logoRow) {
    (set("ay", "start"), set("mt", push("--h", "--ch", 0, VLIMIT)));
    if (oy) set("ty", `min(${ny}, ${slack("--h", "--ch", 0, VLIMIT)})`);
  } else {
    const b = r === g.rows ? bleed : 0;
    (set("ay", "end"), set("mb", push("--h", "--ch", b, VLIMIT)));
    if (oy) set("ty", `max(${ny}, calc(-1 * ${slack("--h", "--ch", b, VLIMIT)}))`);
  }
  return out;
}

export function FloatingImages({ images = [], logo, logoDims, siteTitle }) {
  const items = images.filter((i) => i.image?.asset);
  const desk = desktopGrid(items.length);
  const mob = mobileGrid(items.length);
  const deskSpots = spreadSpots(desk);
  const mobSpots = spreadSpots(mob);

  return (
    <section
      className={styles.stage}
      style={{ ...gridVars(desk, ""), ...gridVars(mob, "-m") }}
      aria-label="Scarr's Pizza"
    >
      <h1 className={styles.logo} style={{ "--ar": logoDims ? logoDims.width / logoDims.height : 2 }}>
        {logo?.asset ? (
          <Image
            src={urlFor(logo).width(1000).url()}
            alt={siteTitle || "Scarr's Pizza"}
            width={logoDims?.width || 1000}
            height={logoDims?.height || 500}
            sizes="(min-width: 768px) 33vw, 80vw"
            loading="eager"
            fetchPriority="high"
          />
        ) : (
          <span className="type-display">{siteTitle || "Scarr's Pizza"}</span>
        )}
      </h1>

      {items.map((item, i) => {
        const d = deskSpots[i];
        const m = mobSpots[i];
        if (!d && !m) return null;
        const size = SIZES[item.size] ?? AUTO_SIZES[i % AUTO_SIZES.length];
        const bleed = BLEED[i % BLEED.length];
        const ox = (item.offsetX || 0) / 100;
        const oy = (item.offsetY || 0) / 100;
        const style = {
          ...(d ? { "--row": d[0], "--col": d[1], ...placement(desk, d, i, bleed, "", ox, oy) } : {}),
          ...(m ? { "--row-m": m[0], "--col-m": m[1], ...placement(mob, m, i, bleed, "-m", ox, oy) } : {}),
          "--S": size,
          "--ar": item.dims ? item.dims.width / item.dims.height : 1,
          "--r": `${TILT[i % TILT.length]}deg`,
          "--dx": `${(i % 3) * 3 - 3}px`,
          "--dy": `${-5 - (i % 3) * 2}px`,
          animationDelay: `${-((i * 1.3) % 6)}s`,
          animationDuration: `${5 + (i % 3)}s`,
        };
        const hide = !m ? styles.desktopOnly : !d ? styles.mobileOnly : "";
        const frame = (
          <span className={styles.frame}>
            <Image
              src={urlFor(item.image).width(1600).url()}
              alt={item.alt || ""}
              width={item.dims?.width || 1600}
              height={item.dims?.height || 1600}
              sizes={`(min-width: 768px) ${Math.round(40 * size)}vw, ${Math.round(70 * size)}vw`}
              // Every home image is on the first screen, so none should wait to load.
              loading="eager"
            />
            {item.caption && <figcaption className={styles.caption}>{item.caption}</figcaption>}
          </span>
        );
        return (
          <figure key={item._key} className={`${styles.item} ${hide}`} style={style}>
            {item.link ? (
              // No prefetch: most visitors tap Order Online, so don't load pages they won't open.
              <SmartLink href={item.link} newTab={Boolean(item.newTab)} prefetch={false} className={styles.link}>
                {frame}
              </SmartLink>
            ) : (
              frame
            )}
          </figure>
        );
      })}
    </section>
  );
}
