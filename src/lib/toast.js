// Toast (the restaurant's point of sale) stock, through Toast's stock API.
// Toast holds the master count for merch. Set in .env.local / Vercel, from
// Toast Web → Integrations → Toast API access → Manage credentials:
//   TOAST_CLIENT_ID, TOAST_CLIENT_SECRET
//   TOAST_API_BASE         – the "API hostname"
//   TOAST_RESTAURANT_GUID  – the location's GUID
// Reading needs the stock:read scope. Lowering Toast's count after a web sale
// needs stock:write, which Toast grants through the restaurant's account rep.
// Items are identified by Toast's multiLocationId (it stays the same when a
// menu is republished).

export const toastEnabled = () =>
  Boolean(
    process.env.TOAST_CLIENT_ID &&
    process.env.TOAST_CLIENT_SECRET &&
    process.env.TOAST_API_BASE &&
    process.env.TOAST_RESTAURANT_GUID,
  );

const TIMEOUT_MS = 5000;
const MENUS_TIMEOUT_MS = 20000; // the menus download is large

const baseUrl = () => {
  const base = process.env.TOAST_API_BASE.trim().replace(/\/+$/, "");
  return /^https?:\/\//.test(base) ? base : `https://${base}`;
};

// The login token is reused until shortly before it expires.
let saved = null;
async function getToken() {
  if (saved && saved.expires > Date.now()) return saved.token;
  const res = await fetch(`${baseUrl()}/authentication/v1/authentication/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      clientId: process.env.TOAST_CLIENT_ID,
      clientSecret: process.env.TOAST_CLIENT_SECRET,
      userAccessType: "TOAST_MACHINE_CLIENT",
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Toast login failed: ${res.status}`);
  const { token } = await res.json();
  if (!token?.accessToken) throw new Error("Toast login returned no token");
  saved = { token: token.accessToken, expires: Date.now() + ((token.expiresIn || 600) - 300) * 1000 };
  return saved.token;
}

async function toast(path, { timeout = TIMEOUT_MS, ...init } = {}) {
  const res = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${await getToken()}`,
      "Toast-Restaurant-External-ID": process.env.TOAST_RESTAURANT_GUID,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) {
    // A new permission only shows up in a new token, so log in again next time.
    if (res.status === 401 || res.status === 403) saved = null;
    throw new Error(`Toast ${init.method || "GET"} ${path} failed: ${res.status} ${await res.text()}`);
  }
  return res.json();
}

// Toast id → units left, for every item that is counted or sold out. Toast
// leaves out items that are simply "in stock" with no count.
export async function getToastStock() {
  const records = await toast("/stock/v1/inventory");
  return new Map(
    records.map((r) => [
      r.multiLocationId,
      r.status === "QUANTITY" ? Math.max(0, Math.floor(r.quantity ?? 0)) : 0,
    ]),
  );
}

// Sets how many are left. `counts`: Toast id → units left.
export async function setToastStock(counts) {
  const body = [...counts].map(([multiLocationId, left]) =>
    left > 0 ? { multiLocationId, status: "QUANTITY", quantity: left } : { multiLocationId, status: "OUT_OF_STOCK" },
  );
  const result = await toast("/stock/v1/inventory/update", { method: "PUT", body: JSON.stringify(body) });
  const invalid = result.filter((r) => r.itemGuidValidity === "INVALID");
  if (invalid.length) throw new Error(`Toast doesn't know ${invalid.map((r) => r.multiLocationId).join(", ")}`);
}

// Everything on Toast's Merch menu: one row per item, plus one per size.
// A size's `parentId` is its item. `stock` is null when Toast has no count.
export async function listToastMerch() {
  const [menus, stock] = await Promise.all([toast("/menus/v2/menus", { timeout: MENUS_TIMEOUT_MS }), getToastStock()]);
  const items = (menus.menus || [])
    .filter((menu) => /merch/i.test(menu.name))
    .flatMap((menu) => menu.menuGroups || [])
    .flatMap((group) => group.menuItems || []);

  const rows = new Map();
  const add = (row) => rows.set(row._key, row);
  for (const item of items) {
    const id = item.multiLocationId;
    add({ _key: id, id, item: item.name.trim(), price: item.price ?? null, stock: stock.get(id) ?? null });
    for (const groupRef of item.modifierGroupReferences || []) {
      const group = menus.modifierGroupReferences[groupRef];
      for (const optionRef of group?.modifierOptionReferences || []) {
        const option = menus.modifierOptionReferences[optionRef];
        if (!option) continue;
        add({
          _key: `${id}-${option.multiLocationId}`,
          id: option.multiLocationId,
          parentId: id,
          item: item.name.trim(),
          list: group.name.trim(),
          size: option.name.trim(),
          stock: stock.get(option.multiLocationId) ?? null,
        });
      }
    }
  }
  return [...rows.values()];
}
