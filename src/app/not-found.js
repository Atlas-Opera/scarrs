import { NotFoundContent } from "@/components/NotFoundContent";
import { SiteHeader } from "@/components/SiteHeader";
import { getSettings } from "@/sanity/fetch";

export const metadata = { title: "Page not found" };

// For addresses that match no route at all (e.g. /a/b/c). These render outside
// the site layout, so the Order Online / Menu header is added here.
// Missing pages and products inside the site use (site)/not-found.js instead.
export default async function NotFound() {
  const settings = await getSettings();
  return (
    <>
      <SiteHeader settings={settings} />
      <main>
        <NotFoundContent settings={settings} />
      </main>
    </>
  );
}
