"use client";

import { usePathname } from "next/navigation";
import { isActivePath } from "@/lib/links";
import { SmartLink } from "./SmartLink";

// Used for the main menu and page sub menus. The link for the page that is
// open gets aria-current="page", which the styles use for the active state.
export function NavLinks({ links, className, listClassName, linkClassName, label }) {
  const pathname = usePathname();
  if (!links?.length) return null;
  return (
    <nav aria-label={label} className={className}>
      <ul className={listClassName}>
        {links.map((link) => (
          <li key={link._key}>
            <SmartLink
              href={link.url}
              aria-current={isActivePath(link.url, pathname) ? "page" : undefined}
              className={linkClassName}
            >
              {link.title}
            </SmartLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
