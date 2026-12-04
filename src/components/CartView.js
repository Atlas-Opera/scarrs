"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { formatPrice } from "@/lib/format";
import { taxOn } from "@/lib/price";
import { useCart } from "./CartProvider";

export function CartView({ shippingEnabled, shippingRate, pickupAddress, taxRate = 0 }) {
  const { items, ready, setQuantity, subtotal } = useCart();
  const [fulfillment, setFulfillment] = useState("pickup");
  const [status, setStatus] = useState({ loading: false, error: null });

  if (!ready) return null;
  if (items.length === 0) {
    return (
      <p className="type-body">
        Your cart is empty.{" "}
        <Link href="/shop" className="underline underline-offset-2">
          Go to the shop
        </Link>
      </p>
    );
  }

  const shipping = fulfillment === "shipped" ? shippingRate : 0;
  // Per line, like Stripe, so the cart total matches checkout to the cent.
  const tax = items.reduce((sum, i) => sum + taxOn(i.price * i.quantity, taxRate), 0);
  const total = subtotal + shipping + tax;

  async function checkout() {
    setStatus({ loading: true, error: null });
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fulfillment,
          items: items.map(({ productId, variantKey, quantity }) => ({ productId, variantKey, quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed");
      window.location.href = data.url;
    } catch (err) {
      setStatus({ loading: false, error: err.message });
    }
  }

  return (
    <div className="grid gap-10 md:grid-cols-[1fr_320px]">
      <ul className="divide-y divide-line border-y border-line">
        {items.map((item) => (
          <li key={`${item.productId}-${item.variantKey}`} className="flex items-center gap-4 py-4">
            {item.imageUrl && (
              <Image src={item.imageUrl} alt="" width={80} height={80} className="h-20 w-20 object-cover" />
            )}
            <div className="flex-1">
              <Link href={`/shop/${item.slug}`} className="type-title font-bold">
                {item.title}
              </Link>
              <p className="type-small text-muted uppercase">{item.variantLabel}</p>
            </div>
            <input
              type="number"
              min={0}
              max={item.maxStock}
              value={item.quantity}
              aria-label={`Quantity of ${item.title}`}
              onChange={(e) => setQuantity(item.productId, item.variantKey, Number(e.target.value))}
              className="w-16 border border-line px-2 py-1 text-center"
            />
            <p className="w-20 text-right">{formatPrice(item.price * item.quantity)}</p>
          </li>
        ))}
      </ul>

      <aside className="flex flex-col gap-5 border border-ink p-5 md:sticky md:top-[136px] md:self-start">
        <fieldset className="flex flex-col gap-2">
          <legend className="type-title mb-3 font-bold">How do you want it?</legend>
          <label className="flex gap-2">
            <input
              type="radio"
              name="fulfillment"
              checked={fulfillment === "pickup"}
              onChange={() => setFulfillment("pickup")}
            />
            Pickup{pickupAddress ? ` at ${pickupAddress}` : ""}
          </label>
          {shippingEnabled && (
            <label className="flex gap-2">
              <input
                type="radio"
                name="fulfillment"
                checked={fulfillment === "shipped"}
                onChange={() => setFulfillment("shipped")}
              />
              Ship it ({formatPrice(shippingRate)})
            </label>
          )}
        </fieldset>
        <dl className="grid grid-cols-2 gap-1 border-t border-line pt-4 text-copy">
          <dt>Subtotal</dt>
          <dd className="text-right">{formatPrice(subtotal)}</dd>
          <dt>Shipping</dt>
          <dd className="text-right">{formatPrice(shipping)}</dd>
          <dt>Sales tax ({taxRate}%)</dt>
          <dd className="text-right">{formatPrice(tax)}</dd>
          <dt className="mt-2 border-t border-line pt-2 font-bold">Total</dt>
          <dd className="mt-2 border-t border-line pt-2 text-right font-bold">{formatPrice(total)}</dd>
        </dl>
        <button type="button" onClick={checkout} disabled={status.loading} className="btn-navy w-full">
          {status.loading ? "Opening checkout…" : "Checkout"}
        </button>
        {status.error && (
          <p className="text-sm text-red-700" role="alert">
            {status.error}
          </p>
        )}
      </aside>
    </div>
  );
}
