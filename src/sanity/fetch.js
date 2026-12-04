import { cacheLife, cacheTag } from "next/cache";
import { client } from "./client";
import { isSanityConfigured } from "./env";
import {
  CATEGORIES_QUERY,
  HOME_QUERY,
  MENU_PAGE_QUERY,
  PAGE_QUERY,
  PAGE_SLUGS_QUERY,
  PRESS_QUERY,
  PRODUCT_QUERY,
  PRODUCT_SLUGS_QUERY,
  PRODUCTS_QUERY,
  SETTINGS_QUERY,
} from "./queries";

// Cached reads, tagged by document type, kept for up to a day. Edits still show
// right away: on the live site the Sanity webhook (/api/revalidate) and the
// Stripe webhook clear the tags; locally the dev listener
// (src/sanity/devListener.js) does the same whenever you publish.
async function cachedFetch(tag, query, params = {}, fallback = null) {
  "use cache";
  cacheTag(tag);
  cacheLife("days");
  if (!isSanityConfigured) return fallback;
  return (await client.fetch(query, params)) ?? fallback;
}

export const getSettings = () => cachedFetch("siteSettings", SETTINGS_QUERY);
export const getHomePage = () => cachedFetch("homePage", HOME_QUERY);
export const getMenuPage = () => cachedFetch("menuPage", MENU_PAGE_QUERY);
export const getPage = (slug) => cachedFetch("page", PAGE_QUERY, { slug });
export const getPageSlugs = () => cachedFetch("page", PAGE_SLUGS_QUERY, {}, []);
export const getPress = () => cachedFetch("pressItem", PRESS_QUERY, {}, []);
export const getProducts = () => cachedFetch("products", PRODUCTS_QUERY, {}, []);
export const getProduct = (slug) => cachedFetch("products", PRODUCT_QUERY, { slug });
export const getProductSlugs = () => cachedFetch("products", PRODUCT_SLUGS_QUERY, {}, []);
export const getCategories = () => cachedFetch("productCategory", CATEGORIES_QUERY, {}, []);
