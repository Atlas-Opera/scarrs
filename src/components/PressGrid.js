import Image from "next/image";
import { urlFor } from "@/sanity/image";
import styles from "./PressGrid.module.scss";
import { RichText } from "./RichText";

// Figma frame 22: image, headline, publication (grey), short excerpt, "View ↗".
// On desktop each item sits 50px lower than the one to its left, and items
// drop in from above one after another on load (see PressGrid.module.scss).
export function PressGrid({ items = [] }) {
  if (!items.length) return <p className="type-body">No press yet.</p>;
  return (
    <ul className="grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item, i) => (
        <li key={item._id} className={styles.item} style={{ "--i": i }}>
          {item.image?.asset && (
            <Image
              src={urlFor(item.image).width(800).height(560).url()}
              alt=""
              width={800}
              height={560}
              sizes="(min-width: 1024px) 26vw, (min-width: 640px) 45vw, 100vw"
              loading={i < 3 ? "eager" : undefined}
              className="aspect-[10/7] h-auto w-full object-cover"
            />
          )}
          <h2 className="type-title">{item.title}</h2>
          {item.publication && <p className="type-meta">{item.publication}</p>}
          <RichText value={item.excerpt} className="type-small flex flex-col gap-2" />
          {item.url && (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="self-start font-medium uppercase underline underline-offset-4"
            >
              View ↗<span className="sr-only"> {item.title} (opens in a new tab)</span>
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
