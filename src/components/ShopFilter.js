"use client";

import Link from "next/link";
import { createContext, useContext, useState } from "react";
import { CartCount } from "./CartCount";
import { ProductCard } from "./ProductCard";

// Shared state for the sidebar filters and the product grid.
const FilterContext = createContext({ category: "all", setCategory: () => {} });

export function ShopFilterProvider({ children }) {
  const [category, setCategory] = useState("all");
  return <FilterContext.Provider value={{ category, setCategory }}>{children}</FilterContext.Provider>;
}

// Sidebar: Cart button, then All / category buttons (a dropdown on mobile).
export function ShopSidebar({ categories = [] }) {
  const { category, setCategory } = useContext(FilterContext);
  const options = [{ slug: "all", title: "All" }, ...categories];
  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-1 md:gap-[52px]">
      <Link href="/cart" className="btn-box">
        <CartCount />
      </Link>
      {categories.length > 0 && (
        <>
          <ul className="hidden flex-col gap-[10px] md:flex" aria-label="Filter merch">
            {options.map((c) => (
              <li key={c.slug}>
                <button
                  type="button"
                  aria-pressed={category === c.slug}
                  onClick={() => setCategory(c.slug)}
                  className="btn-box w-full cursor-pointer"
                >
                  {c.title}
                </button>
              </li>
            ))}
          </ul>
          <select
            aria-label="Filter merch"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            // Own style (not btn-box): a hover state would fight the arrow background.
            className="block min-h-10 w-full cursor-pointer appearance-none rounded-none border border-ink bg-ink bg-[length:12px] bg-[right_14px_center] bg-no-repeat py-2 pr-9 pl-3 text-center text-copy font-light tracking-[0.06em] text-paper uppercase md:hidden"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M0 0h12L6 8z' fill='white'/%3E%3C/svg%3E\")",
            }}
          >
            {options.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.title}
              </option>
            ))}
          </select>
        </>
      )}
    </div>
  );
}

export function ShopGrid({ products = [] }) {
  const { category } = useContext(FilterContext);
  const shown = category === "all" ? products : products.filter((p) => p.category?.slug === category);
  if (!products.length) return <p className="type-body">No merch yet.</p>;
  if (!shown.length) return <p className="type-body">Nothing in this category right now.</p>;
  return (
    <ul className="grid grid-cols-1 gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
      {shown.map((p, i) => (
        <li key={p._id}>
          <ProductCard product={p} eager={i < 3} />
        </li>
      ))}
    </ul>
  );
}
