import Image from "next/image";
import { notFound } from "next/navigation";
import { NavLinks } from "@/components/NavLinks";
import { PageShell, sidebarListClass } from "@/components/PageShell";
import { PressGrid } from "@/components/PressGrid";
import { RichText } from "@/components/RichText";
import { buildMetadata } from "@/lib/seo";
import { getPage, getPageSlugs, getPress, getSettings } from "@/sanity/fetch";
import { urlFor } from "@/sanity/image";

// Pages come from Sanity, so a "not found" here is expected (shows the 404
// page). This turns off Next's dev-only instant-navigation check for this
// route, which otherwise reports every 404 as an error. Prerendering is unaffected.
export const instant = false;

// Cache Components needs at least one param at build time; the placeholder 404s.
export async function generateStaticParams() {
  const slugs = await getPageSlugs();
  return slugs.length ? slugs.map((slug) => ({ slug })) : [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const [page, settings] = await Promise.all([getPage(slug), getSettings()]);
  if (!page) return { title: "Page not found" };
  return buildMetadata({ title: page.title, description: page.seoDescription, image: page.seoImage }, settings);
}

export default async function Page({ params }) {
  const { slug } = await params;
  const [page, settings] = await Promise.all([getPage(slug), getSettings()]);
  if (!page) notFound();

  const press = page.showPressGrid ? await getPress() : null;
  const at = (location) => (page.images || []).filter((img) => img.location === location && img.image?.asset);
  const left = at("left");
  const right = at("right");
  // Text column stays readable (36rem); side images take the rest of the width.
  const cols =
    left.length && right.length
      ? "md:grid-cols-[minmax(0,1fr)_minmax(0,36rem)_minmax(0,1fr)]"
      : left.length
        ? "md:grid-cols-[minmax(0,1fr)_minmax(0,36rem)]"
        : right.length
          ? "md:grid-cols-[minmax(0,36rem)_minmax(0,1fr)]"
          : "md:grid-cols-[minmax(0,36rem)]";

  return (
    <PageShell
      settings={settings}
      // Press grid starts higher (75px from the top on desktop).
      contentTop={page.showPressGrid ? "md:pt-[75px]" : undefined}
      sidebar={
        <NavLinks
          links={page.subMenu}
          label={`${page.title} menu`}
          listClassName={sidebarListClass}
          linkClassName="btn-box"
        />
      }
    >
      <h1 className="sr-only">{page.title}</h1>
      {page.showPressGrid ? (
        <PressGrid items={press} />
      ) : (
        <>
          {/* Figma frame 21: top image above the text, touching the top of the
              screen; side images beside the text, right ones touching the right edge. */}
          <div className={`grid items-start gap-8 md:gap-10 ${cols}`}>
            {left.length > 0 && <ImageStack images={left} from="left" />}
            <div className="flex min-w-0 flex-col gap-8">
              <ImageRow images={at("top")} eager from="top" className="md:-mt-[136px]" />
              <RichText value={page.body} className="type-body flex flex-col gap-5" />
            </div>
            {right.length > 0 && <ImageStack images={right} from="right" className="md:-mr-9" />}
          </div>
          <ImageRow images={at("bottom")} from="bottom" scroll />
        </>
      )}
    </PageShell>
  );
}

// Top / bottom images sit side by side; left / right images stack.
// `from`: the edge the images slide in from (see .reveal-* in globals.css).
function ImageRow({ images, eager = false, from, scroll = false, className = "" }) {
  if (!images.length) return null;
  return (
    <div className={`flex flex-col gap-4 md:flex-row ${className}`}>
      {images.map((img, i) => (
        <Image
          key={img._key}
          src={urlFor(img.image).width(1600).url()}
          alt={img.alt || ""}
          width={1600}
          height={1067}
          sizes={`(min-width: 768px) ${Math.round(45 / images.length)}vw, 100vw`}
          loading={eager && i === 0 ? "eager" : undefined}
          fetchPriority={eager && i === 0 ? "high" : undefined}
          className={`h-auto w-full min-w-0 flex-1 object-cover reveal-${from}${scroll ? " reveal-scroll" : ""}`}
          style={{ "--rd": `${i * 120}ms` }}
        />
      ))}
    </div>
  );
}

function ImageStack({ images, from, className = "" }) {
  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {images.map((img, i) => (
        <Image
          key={img._key}
          src={urlFor(img.image).width(1000).url()}
          // Side images sit beside the text on desktop, so the first one is on screen right away.
          loading={i === 0 ? "eager" : undefined}
          alt={img.alt || ""}
          width={1000}
          height={1250}
          sizes="(min-width: 768px) 40vw, 100vw"
          // The first one is on screen at load; later ones animate as they scroll in.
          className={`h-auto w-full reveal-${from}${i > 0 ? " reveal-scroll" : ""}`}
          style={{ "--rd": `${150 + i * 120}ms` }}
        />
      ))}
    </div>
  );
}
