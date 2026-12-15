// Toast's merch list, saved in Sanity by the site (lib/toastSync.js). The dot
// in the id keeps it private: only signed-in editors and the site can read it.
export const TOAST_CATALOG_ID = "toast.catalog";

// "NewsPaper Black / 2XL", or just "Black Hat".
export const toastName = (row) => (row.size ? `${row.item} / ${row.size}` : row.item);

// Whether a shop size is linked to this Toast row. (Whole items have no parent,
// which comes back as null from a query and undefined from a document.)
export const isLinked = (variant, row) =>
  variant?.toastItemId === row.id && (variant.toastParentId ?? null) === (row.parentId ?? null);

// Ids used by more than one Toast item, e.g. a size list reused on several
// shirts. Toast keeps one count for all of them.
export function sharedIds(items) {
  const parents = new Map();
  for (const row of items) {
    if (row.parentId) parents.set(row.id, (parents.get(row.id) || new Set()).add(row.parentId));
  }
  return new Set([...parents].filter(([, p]) => p.size > 1).map(([id]) => id));
}

// A size's count: its own, or 0 when the whole item is sold out, or null when
// Toast isn't counting it.
export function rowStock(row, items) {
  if (row.stock != null) return row.stock;
  if (!row.parentId) return null;
  return items.find((i) => i.id === row.parentId && !i.parentId)?.stock === 0 ? 0 : null;
}

export const stockText = (stock) => (stock == null ? "no count in Toast" : stock === 0 ? "sold out" : `${stock} left`);
