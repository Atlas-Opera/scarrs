"use client";

import { useCallback, useEffect, useState } from "react";
import { useClient } from "sanity";
import { apiVersion } from "../env";
import { TOAST_CATALOG_ID } from "../toastCatalog";

const QUERY = `{
  "catalog": *[_id == $id][0]{ updatedAt, items },
  "products": *[_type == "product" && external.enabled != true] | order(title asc){
    _id, title, toastSync, variants[]{ _key, label, stock, toastItemId, toastParentId }
  }
}`;

// Toast's saved merch list and every shop size, plus a refresh from Toast.
export function useToast() {
  const client = useClient({ apiVersion });
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    () =>
      // Drafts first, so links picked but not published yet show up too.
      client
        .fetch(QUERY, { id: TOAST_CATALOG_ID }, { perspective: "drafts" })
        .then(({ catalog, products }) =>
          setData({ items: catalog?.items || [], updatedAt: catalog?.updatedAt, products }),
        )
        .catch(() => setError("Couldn't load the Toast list.")),
    [client],
  );

  useEffect(() => {
    load();
  }, [load]);

  const refresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await fetch("/api/toast/refresh", { method: "POST" });
      if (!res.ok) throw new Error();
      await load();
    } catch {
      setError("Couldn't reach Toast. Try again in a minute.");
    }
    setRefreshing(false);
  };

  return { data, error, refresh, refreshing };
}
