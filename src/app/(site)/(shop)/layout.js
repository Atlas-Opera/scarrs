import { CartProvider } from "@/components/CartProvider";

// Cart code only loads on shop pages, not on the home page or content pages.
export default function ShopLayout({ children }) {
  return <CartProvider>{children}</CartProvider>;
}
