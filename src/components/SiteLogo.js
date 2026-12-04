import Image from "next/image";
import Link from "next/link";
import { urlFor } from "@/sanity/image";

// Logo linking home. Used in the page sidebar and the mobile menu panel.
export function SiteLogo({ settings, className = "w-40" }) {
  const { logo, siteTitle } = settings || {};
  return (
    <Link href="/" aria-label={`${siteTitle || "Scarr's Pizza"} home`} className={`block ${className}`}>
      {logo?.asset ? (
        // Small and always near the top of the screen: load it right away.
        <Image
          src={urlFor(logo).width(600).url()}
          alt=""
          width={settings?.logoDims?.width || 600}
          height={settings?.logoDims?.height || 300}
          sizes="200px"
          loading="eager"
          className="h-auto w-full"
        />
      ) : (
        <span className="font-bold">{siteTitle || "Scarr's Pizza"}</span>
      )}
    </Link>
  );
}
