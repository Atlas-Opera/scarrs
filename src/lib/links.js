// Links in Sanity are plain strings: "/contact" (this site) or "https://…" (elsewhere).
export function isExternalUrl(url) {
  return /^https?:\/\//i.test(url || "");
}

// Props for an <a>/<Link>: outside links open in a new tab unless told otherwise.
export function linkProps(url, newTab) {
  const openNew = newTab ?? isExternalUrl(url);
  return openNew ? { target: "_blank", rel: "noopener noreferrer" } : {};
}

// True when a menu link points at the page currently open.
export function isActivePath(url, pathname) {
  if (!url || isExternalUrl(url)) return false;
  const clean = (p) => p.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  return clean(url) === clean(pathname);
}
