import { defineQuery } from "next-sanity";

// ---------- Site-wide ----------

export const SETTINGS_QUERY = defineQuery(`*[_id == "siteSettings"][0]{
  siteTitle, logo, "logoDims": logo.asset->metadata.dimensions{ width, height }, siteIcon, menu, addresses, socialLinks, storePhone, storeEmail, orderButton,
  seoDescription, seoImage, pickupAddress, shippingEnabled, shippingFlatRate, salesTaxRate, discountCodesEnabled
}`);

export const HOME_QUERY = defineQuery(`*[_id == "homePage"][0]{
  floatingImages[]{ ..., "dims": image.asset->metadata.dimensions{ width, height } },
  seoDescription
}`);

// ---------- Pages ----------

// Expands embedded contact forms so the page can render them directly.
const bodyProjection = `body[]{
  ...,
  _type == "formEmbed" => {
    ...,
    "form": form->{ _id, title, fields, submitLabel, successMessage }
  }
}`;

export const PAGE_QUERY = defineQuery(`*[_type == "page" && slug.current == $slug][0]{
  _id, title, "slug": slug.current, showPressGrid, subMenu, images,
  ${bodyProjection},
  seoDescription, seoImage
}`);

export const PAGE_SLUGS_QUERY = defineQuery(`*[_type == "page" && defined(slug.current)].slug.current`);

export const PRESS_QUERY = defineQuery(`*[_type == "pressItem"] | order(date desc){
  _id, title, publication, date, image, excerpt, url
}`);

export const MENU_PAGE_QUERY = defineQuery(`*[_id == "menuPage"][0]{
  intro, seoDescription, seoImage,
  menus[]{ _key, title, "anchor": anchor.current, intro, sections[]{ _key, heading, items }, notes }
}`);

// ---------- Merch ----------

const productFields = `
  _id,
  title,
  "slug": slug.current,
  price,
  discount,
  external,
  "category": category->{ title, "slug": slug.current },
  images,
  description,
  variants[]{ _key, label, sku, stock }
`;

export const PRODUCTS_QUERY = defineQuery(`
  *[_type == "product" && active == true && defined(slug.current)]
    | order(orderRank asc, title asc) { ${productFields} }
`);

export const PRODUCT_QUERY = defineQuery(`
  *[_type == "product" && active == true && slug.current == $slug][0] { ${productFields} }
`);

export const PRODUCT_SLUGS_QUERY = defineQuery(`
  *[_type == "product" && active == true && defined(slug.current)].slug.current
`);

export const CATEGORIES_QUERY = defineQuery(`
  *[_type == "productCategory" && defined(slug.current)] | order(orderRank asc, title asc){ _id, title, "slug": slug.current }
`);

// Used at checkout: always read fresh (no CDN, no cache).
export const CHECKOUT_PRODUCTS_QUERY = defineQuery(`
  *[_type == "product" && active == true && _id in $ids] { ${productFields} }
`);

// Used by the form submit API.
export const FORM_QUERY = defineQuery(`*[_type == "contactForm" && _id == $id][0]{
  _id, title, fields, recipients, bcc
}`);
