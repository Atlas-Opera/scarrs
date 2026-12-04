import Image from "next/image";
import Link from "next/link";
import { urlFor } from "@/sanity/image";

// The 404 message: logo, then "Does someone need some pizza? or go home".
export function NotFoundContent({ settings }) {
  const { logo, logoDims, siteTitle } = settings || {};
  return (
    <div className="grid min-h-svh place-items-center px-6 py-24 text-center">
      <div className="flex flex-col items-center gap-8">
        <Link href="/" aria-label={`${siteTitle || "Scarr's Pizza"} home`}>
          {logo?.asset ? (
            <Image
              src={urlFor(logo).width(800).url()}
              alt=""
              width={logoDims?.width || 800}
              height={logoDims?.height || 400}
              sizes="(min-width: 768px) 360px, 70vw"
              loading="eager"
              className="h-auto w-[min(70vw,360px)]"
            />
          ) : (
            <span className="type-display">{siteTitle || "Scarr's Pizza"}</span>
          )}
        </Link>
        <h2 className="type-lead">
          Does someone need some pizza?
        </h2>
      </div>
    </div>
  );
}
