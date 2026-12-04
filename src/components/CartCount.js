"use client";

import { useCart } from "./CartProvider";

export function CartCount() {
  const { count, ready } = useCart();
  return <span aria-live="polite">Cart{ready && count > 0 ? ` (${count})` : ""}</span>;
}
