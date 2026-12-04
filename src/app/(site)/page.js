import { FloatingImages } from "@/components/FloatingImages";
import { buildMetadata } from "@/lib/seo";
import { getHomePage, getSettings } from "@/sanity/fetch";

export async function generateMetadata() {
  const [home, settings] = await Promise.all([getHomePage(), getSettings()]);
  return buildMetadata({ description: home?.seoDescription }, settings);
}

export default async function HomePage() {
  const [home, settings] = await Promise.all([getHomePage(), getSettings()]);
  return (
    <FloatingImages
      images={home?.floatingImages}
      logo={settings?.logo}
      logoDims={settings?.logoDims}
      siteTitle={settings?.siteTitle}
    />
  );
}
