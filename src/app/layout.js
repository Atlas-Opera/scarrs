import localFont from "next/font/local";
import { buildMetadata } from "@/lib/seo";
import { getSettings } from "@/sanity/fetch";
import { urlFor } from "@/sanity/image";
import "./globals.css";
import "@/styles/site.scss";

// 42dot Sans (SIL Open Font License), self-hosted: one 22 KB variable file
// covers every weight, with no request to a font service.
const sans = localFont({
  src: "../fonts/42dot-sans-latin-variable.woff2",
  weight: "300 800",
  variable: "--font-42dot",
  display: "swap",
});

// Site-wide defaults from Site settings: title, SEO description, share image, icon.
export async function generateMetadata() {
  const settings = await getSettings();
  const siteTitle = settings?.siteTitle || "Scarr's Pizza";
  // Site icon from Sanity, resized and kept as PNG by Sanity's CDN.
  const iconAt = (size) => urlFor(settings.siteIcon).width(size).height(size).format("png").url();
  const icons = settings?.siteIcon?.asset
    ? {
        icon: [
          { url: iconAt(32), sizes: "32x32", type: "image/png" },
          { url: iconAt(192), sizes: "192x192", type: "image/png" },
        ],
        apple: [{ url: iconAt(180), sizes: "180x180", type: "image/png" }],
      }
    : undefined;
  const base = buildMetadata({}, settings);
  return {
    ...base,
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    title: { default: siteTitle, template: `%s | ${siteTitle}` },
    openGraph: { ...base.openGraph, siteName: siteTitle, type: "website" },
    ...(icons ? { icons } : {}),
  };
}

export const viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={sans.variable}>
      <body>{children}</body>
    </html>
  );
}
