import { SiteLogo } from "./SiteLogo";

// Inner page layout (Figma frames 21–24): a left column with the sub menu
// (or shop filters) at the top and the logo at the bottom; content on the right.
// On mobile the sub menu sits above the content and the logo below it.
// `contentTop` sets the desktop space above the content (default 136px, level
// with the sidebar boxes). The Press page uses 75px.
export function PageShell({ settings, sidebar, children, contentTop = "md:pt-[136px]" }) {
  return (
    <div className="grid min-h-svh grid-cols-1 gap-8 px-4 pt-20 pb-8 md:grid-cols-[180px_1fr] md:gap-12 md:px-3 md:pt-0 md:pb-0">
      <aside className="flex flex-col justify-between gap-8 md:sticky md:top-0 md:h-svh md:pt-[136px] md:pb-6">
        <div>{sidebar}</div>
        <SiteLogo settings={settings} className="hidden w-[170px] md:block" />
      </aside>
      <div className={`flex min-w-0 flex-col gap-10 md:pr-6 md:pb-16 ${contentTop}`}>
        {children}
        <SiteLogo settings={settings} className="w-36 md:hidden" />
      </div>
    </div>
  );
}

// Sub menu as boxed buttons. Phones: two per row (wrapping). Desktop: one
// column in the sidebar.
export const sidebarListClass = "grid grid-cols-2 gap-2 md:grid-cols-1 md:gap-[10px]";
