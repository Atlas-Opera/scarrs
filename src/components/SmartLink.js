import Link from "next/link";
import { isExternalUrl, linkProps } from "@/lib/links";

// Uses next/link for pages on this site and a plain <a> for outside links.
// Outside links open in a new tab unless `newTab` says otherwise.
export function SmartLink({ href, newTab, prefetch, children, ...rest }) {
  if (!href) return <span {...rest}>{children}</span>;
  if (isExternalUrl(href) || /^(mailto:|tel:)/.test(href)) {
    return (
      <a href={href} {...linkProps(href, newTab)} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} prefetch={prefetch} {...linkProps(href, newTab)} {...rest}>
      {children}
    </Link>
  );
}
