"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "scarrs-cart-v1";
const EMPTY = [];

// Cart lives in the browser (localStorage). Prices and stock shown here are only
// for display: the checkout API re-reads both from Sanity before charging.
let cartItems = EMPTY;
let loaded = false;
const listeners = new Set();

function load() {
  if (loaded) return;
  loaded = true;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    cartItems = Array.isArray(saved) ? saved : EMPTY;
  } catch {
    cartItems = EMPTY;
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  // Keep tabs in sync.
  const onStorage = (e) => {
    if (e.key !== STORAGE_KEY) return;
    loaded = false;
    load();
    emit();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  load();
  return cartItems;
}

function update(updater) {
  load();
  cartItems = updater(cartItems);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cartItems));
  emit();
}

const sameLine = (a, productId, variantKey) => a.productId === productId && a.variantKey === variantKey;

export function CartProvider({ children }) {
  const items = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  const addItem = useCallback((item, quantity = 1) => {
    update((prev) => {
      const existing = prev.find((i) => sameLine(i, item.productId, item.variantKey));
      if (!existing) return [...prev, { ...item, quantity }];
      return prev.map((i) =>
        i === existing
          ? { ...i, maxStock: item.maxStock, quantity: Math.min(i.quantity + quantity, item.maxStock ?? Infinity) }
          : i,
      );
    });
  }, []);

  const setQuantity = useCallback((productId, variantKey, quantity) => {
    update((prev) =>
      quantity <= 0
        ? prev.filter((i) => !sameLine(i, productId, variantKey))
        : prev.map((i) => (sameLine(i, productId, variantKey) ? { ...i, quantity } : i)),
    );
  }, []);

  const clear = useCallback(() => update(() => EMPTY), []);

  const value = useMemo(
    () => ({
      items,
      ready,
      addItem,
      setQuantity,
      clear,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((n, i) => n + i.quantity * i.price, 0),
    }),
    [items, ready, addItem, setQuantity, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
