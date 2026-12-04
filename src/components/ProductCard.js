"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { salePrice } from "@/lib/price";
import { urlFor } from "@/sanity/image";
import { useCart } from "./CartProvider";
import { Price } from "./Price";
import styles from "./ProductCard.module.scss";

// Per the design: title, image, then price + button. One-size items add straight
// to the cart; items with sizes link to their page to pick one; items sold
// elsewhere show their own button label and open the outside store.
export function ProductCard({ product, eager = false }) {
  const image = product.images?.[0];
  const href = `/shop/${product.slug}`;
  return (
    <article className={styles.card}>
      <h2 className={styles.title}>
        <Link href={href}>{product.title}</Link>
      </h2>
      <Link href={href} tabIndex={-1} aria-hidden="true">
        {image ? (
          <Image
            className={styles.image}
            src={urlFor(image).width(800).height(800).url()}
            alt=""
            width={800}
            height={800}
            sizes="(min-width: 1024px) 24vw, (min-width: 640px) 42vw, 90vw"
            loading={eager ? "eager" : undefined}
          />
        ) : (
          <div className={styles.image} />
        )}
      </Link>
      <div className={styles.footer}>
        <Price product={product} className={styles.price} />
        <CardAction product={product} image={image} href={href} />
      </div>
    </article>
  );
}

function CardAction({ product, image, href }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const variants = product.variants || [];

  if (product.external?.enabled) {
    return product.external.url ? (
      <a href={product.external.url} target="_blank" rel="noopener noreferrer" className={styles.button}>
        {product.external.buttonLabel || "Purchase item"}
      </a>
    ) : null;
  }

  const inStock = variants.filter((v) => v.stock > 0);
  if (!inStock.length)
    return (
      <span className={styles.button} aria-disabled="true">
        Sold out
      </span>
    );
  if (variants.length > 1) {
    return (
      <Link href={href} className={styles.button}>
        Choose size
      </Link>
    );
  }

  const variant = inStock[0];
  return (
    <button
      type="button"
      className={styles.button}
      onClick={() => {
        addItem({
          productId: product._id,
          variantKey: variant._key,
          variantLabel: variant.label,
          title: product.title,
          slug: product.slug,
          price: salePrice(product),
          imageUrl: image ? urlFor(image).width(200).height(200).url() : null,
          maxStock: variant.stock,
        });
        setAdded(true);
        setTimeout(() => setAdded(false), 1500);
      }}
    >
      {added ? "Added" : "Add to cart"}
    </button>
  );
}
