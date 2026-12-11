import Image from "next/image";
import { notFound } from "next/navigation";
import Link from "next/link";
import { AddToCart } from "@/components/AddToCart";
import { CartCount } from "@/components/CartCount";
import { PageShell, sidebarListClass } from "@/components/PageShell";
import { Price } from "@/components/Price";
import { RichText } from "@/components/RichText";
import { buildMetadata } from "@/lib/seo";
import { getProduct, getProductSlugs, getSettings } from "@/sanity/fetch";
import { urlFor } from "@/sanity/image";

// Products come from Sanity, so a "not found" here is expected (shows the 404
// page). This turns off Next's dev-only instant-navigation check for this
// route, which otherwise reports every 404 as an error. Prerendering is unaffected.
export const instant = false;

// Cache Components needs at least one param at build time; the placeholder 404s.
export async function generateStaticParams() {
  const slugs = await getProductSlugs();
  return slugs.length ? slugs.map((slug) => ({ slug })) : [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([getProduct(slug), getSettings()]);
  if (!product) return { title: "Page not found" };
  return buildMetadata({ title: product.title, image: product.images?.[0] }, settings);
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([getProduct(slug), getSettings()]);
  if (!product) notFound();

  const [main, ...rest] = product.images || [];
  const cartImage = main ? urlFor(main).width(200).height(200).url() : null;
  const external = product.external?.enabled ? product.external : null;

  const sidebar = (
    <div className={sidebarListClass}>
      <Link href="/cart" className="btn-box">
        <CartCount />
      </Link>
      <Link href="/shop" className="btn-box">
        All merch
      </Link>
    </div>
  );

  return (
    <PageShell settings={settings} sidebar={sidebar}>
      {/* Phones: details first, photos below. Desktop: photos left, details right. */}
      <article className="grid gap-10 md:grid-cols-2">
        <div className="order-2 flex flex-col gap-4 md:order-1">
          {main && (
            <Image
              src={urlFor(main).width(1200).url()}
              alt={main.alt || product.title}
              width={1200}
              height={1200}
              sizes="(min-width: 768px) 40vw, 100vw"
              className="reveal-left h-auto w-full"
              loading="eager"
              fetchPriority="high"
            />
          )}
          {rest.map((img) => (
            <Image
              key={img._key}
              src={urlFor(img).width(1200).url()}
              alt={img.alt || ""}
              width={1200}
              height={1200}
              sizes="(min-width: 768px) 40vw, 100vw"
              className="reveal-left reveal-scroll h-auto w-full"
            />
          ))}
        </div>
        <div className="order-1 flex flex-col gap-6 md:order-2 md:sticky md:top-[136px] md:self-start">
          <div className="flex flex-col gap-2">
            <h1 className="type-display">{product.title}</h1>
            <Price product={product} className="type-lead" />
          </div>
          {external ? (
            external.url && (
              <a href={external.url} target="_blank" rel="noopener noreferrer" className="btn-navy self-start px-8">
                {external.buttonLabel || "Purchase item"}
              </a>
            )
          ) : (
            <AddToCart product={product} imageUrl={cartImage} />
          )}
          <RichText value={product.description} />
        </div>
      </article>
    </PageShell>
  );
}
