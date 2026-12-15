import { getToastStock, listToastMerch, setToastStock } from "./toast";
import { isLinked, TOAST_CATALOG_ID, toastName } from "@/sanity/toastCatalog";
import { writeClient } from "@/sanity/writeClient";

const LINKED_PRODUCTS = `*[_type == "product" && count(variants[defined(toastItemId)]) > 0]{
  _id, title, variants[]{ _key, label, stock, toastItemId, toastParentId }
}`;

// Web orders whose items haven't been taken off Toast's count yet.
const OWED_ORDERS = `*[_type == "order" && toastSynced == false]{ _id, createdAt, items[]{ product, variantKey, quantity } }`;

// A just-placed order is still being sent to Toast by the Stripe webhook, so
// the sync leaves it alone for this long before trying it again.
const RETRY_AFTER_MS = 10 * 60 * 1000;

// What an order sold, as Toast id → quantity. Empty when nothing is linked.
export function toastItemsSold(order, products) {
  const byId = new Map(products.map((p) => [p._id, p]));
  const sold = new Map();
  for (const item of order.items || []) {
    const id = byId.get(item.product?._ref)?.variants?.find((v) => v._key === item.variantKey)?.toastItemId;
    if (id) sold.set(id, (sold.get(id) || 0) + item.quantity);
  }
  return sold;
}

// Site → Toast: takes a web order's items off Toast's count. Items Toast
// doesn't count, or already shows as sold out, have nothing to lower. Throws
// if Toast refuses (e.g. no stock:write permission) or can't be reached.
export async function pushSaleToToast(order, products) {
  const sold = toastItemsSold(order, products);
  if (!sold.size) return;
  const current = await getToastStock();
  const counts = new Map();
  for (const [id, quantity] of sold) {
    if (current.get(id) > 0) counts.set(id, Math.max(0, current.get(id) - quantity));
  }
  if (counts.size) await setToastStock(counts);
}

// Units left for one size: its own count in Toast; with no count of its own,
// 0 when the whole item is sold out. null = Toast isn't counting it.
function stockFor(variant, toastStock) {
  if (toastStock.has(variant.toastItemId)) return toastStock.get(variant.toastItemId);
  return toastStock.get(variant.toastParentId) === 0 ? 0 : null;
}

// Toast → site: copies Toast's count onto every linked size that differs, and
// logs each change in the Inventory log. Web sales Toast hasn't recorded yet
// are sent again first (`retryOwed`), and any still owed are subtracted, so
// sold items never come back into stock. `dryRun` only reports.
export async function syncFromToast({ retryOwed = false, dryRun = false } = {}) {
  const [products, orders] = await Promise.all([writeClient.fetch(LINKED_PRODUCTS), writeClient.fetch(OWED_ORDERS)]);
  if (!products.length) return { linkedProducts: 0, owedOrders: orders.length, changed: [] };

  let owed = orders;
  if (retryOwed && !dryRun) {
    owed = [];
    for (const order of orders) {
      if (Date.now() - new Date(order.createdAt).getTime() < RETRY_AFTER_MS) {
        owed.push(order);
        continue;
      }
      try {
        await pushSaleToToast(order, products);
      } catch (err) {
        console.error(`Lowering Toast stock for ${order._id} failed`, err);
        owed.push(order);
        continue;
      }
      await writeClient.patch(order._id).set({ toastSynced: true }).commit();
    }
  }

  const toastStock = await getToastStock();
  for (const order of owed) {
    for (const [id, quantity] of toastItemsSold(order, products)) {
      if (toastStock.has(id)) toastStock.set(id, Math.max(0, toastStock.get(id) - quantity));
    }
  }

  const now = new Date().toISOString();
  const stamp = Date.now().toString(36);
  const tx = writeClient.transaction();
  const changed = [];
  for (const product of products) {
    for (const v of product.variants) {
      if (!v.toastItemId) continue;
      const stock = stockFor(v, toastStock);
      if (stock == null || stock === v.stock) continue;
      tx.patch(product._id, (p) => p.set({ [`variants[_key=="${v._key}"].stock`]: stock }));
      tx.create({
        _id: `stock-toast-${stamp}-${v._key}`,
        _type: "stockMovement",
        date: now,
        reason: "toast",
        product: { _type: "reference", _ref: product._id, _weak: true },
        productTitle: product.title,
        variantLabel: v.label,
        change: stock - (v.stock ?? 0),
        stockBefore: v.stock ?? 0,
        stockAfter: stock,
      });
      changed.push({ product: product.title, size: v.label, from: v.stock ?? 0, to: stock });
    }
  }
  if (changed.length && !dryRun) await tx.commit();
  return { linkedProducts: products.length, owedOrders: owed.length, changed };
}

// Saves Toast's merch list in Sanity, for the studio's Toast picker and the
// Toast stock page, and refreshes the Toast name shown on each linked size.
export async function saveToastCatalog() {
  const [items, products] = await Promise.all([
    listToastMerch(),
    writeClient.fetch(
      `*[_type == "product" && count(variants[defined(toastItemId)]) > 0]{ _id, variants[]{ _key, toastItemId, toastParentId, toastName } }`,
      {},
      { perspective: "raw" },
    ),
  ]);
  const tx = writeClient
    .transaction()
    .createOrReplace({ _id: TOAST_CATALOG_ID, _type: "toastCatalog", updatedAt: new Date().toISOString(), items });
  for (const product of products) {
    for (const v of product.variants) {
      const row = items.find((i) => isLinked(v, i));
      if (row && toastName(row) !== v.toastName) {
        tx.patch(product._id, (p) => p.set({ [`variants[_key=="${v._key}"].toastName`]: toastName(row) }));
      }
    }
  }
  await tx.commit();
  return items.length;
}
