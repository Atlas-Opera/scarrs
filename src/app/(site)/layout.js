import { SiteHeader } from "@/components/SiteHeader";
import { getSettings } from "@/sanity/fetch";

export default async function SiteLayout({ children }) {
  const settings = await getSettings();
  return (
    <>
      <SiteHeader settings={settings} />
      <main>{children}</main>
    </>
  );
}
