"use client";

import { useState } from "react";
import { salePrice } from "@/lib/price";
import { useCart } from "./CartProvider";

export function AddToCart({ product, imageUrl }) {
  const { addItem } = useCart();
  const variants = product.variants || [];
  const firstInStock = variants.find((v) => v.stock > 0);
  const [variantKey, setVariantKey] = useState(firstInStock?._key || variants[0]?._key);
  const [added, setAdded] = useState(false);

  const variant = variants.find((v) => v._key === variantKey);
  const soldOut = !variant || variant.stock <= 0;

  function handleAdd() {
    if (soldOut) return;
    addItem({
      productId: product._id,
      variantKey: variant._key,
      variantLabel: variant.label,
      title: product.title,
      slug: product.slug,
      price: salePrice(product),
      imageUrl,
      maxStock: variant.stock,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <div className="flex flex-col gap-4">
      {variants.length > 1 && (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Size">
          {variants.map((v) => (
            <button
              key={v._key}
              type="button"
              role="radio"
              aria-checked={v._key === variantKey}
              disabled={v.stock <= 0}
              onClick={() => setVariantKey(v._key)}
              className={`btn-box min-h-0 min-w-[56px] px-3 py-2 text-base disabled:cursor-not-allowed disabled:line-through disabled:opacity-40 ${
                v._key === variantKey ? "bg-ink text-paper" : ""
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}
      <button type="button" onClick={handleAdd} disabled={soldOut} className="btn-navy self-start px-8">
        {soldOut ? "Sold out" : added ? "Added" : "Add to cart"}
      </button>
      {!soldOut && variant.stock <= 5 && <p className="type-small text-muted uppercase">Only {variant.stock} left</p>}
    </div>
  );
}
