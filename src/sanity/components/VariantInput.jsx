"use client";

import { Button, Card, Flex, Select, Stack, Text } from "@sanity/ui";
import { set, unset, useFormValue } from "sanity";
import { isLinked, rowStock, sharedIds, stockText, toastName } from "../toastCatalog";
import { useToast } from "./useToast";

// One size of a product: the usual fields, with a picker on top that says
// which Toast item it matches. It only takes its stock from there while the
// product's "Sync stock with Toast" is on.
export function VariantInput(props) {
  const { value, onChange, readOnly, renderDefault } = props;
  const { data, error, refresh, refreshing } = useToast();
  const syncOn = useFormValue(["toastSync"]) === true;
  const items = data?.items || [];
  const shared = sharedIds(items);

  const linkedId = value?.toastItemId;
  const current = items.find((i) => isLinked(value, i));

  // Other shop sizes that already use a Toast item.
  const usedBy = (row) =>
    (data?.products || []).flatMap((p) =>
      (p.variants || [])
        .filter((v) => v.toastItemId === row.id && v._key !== value?._key)
        .map((v) => `${p.title} (${v.label})`),
    );

  const pick = (event) => {
    const row = items.find((i) => i._key === event.currentTarget.value);
    if (!row) {
      onChange([unset(["toastItemId"]), unset(["toastParentId"]), unset(["toastName"])]);
      return;
    }
    const stock = rowStock(row, items);
    onChange([
      set(row.id, ["toastItemId"]),
      row.parentId ? set(row.parentId, ["toastParentId"]) : unset(["toastParentId"]),
      set(toastName(row), ["toastName"]),
      ...(syncOn && stock != null ? [set(stock, ["stock"])] : []),
    ]);
  };

  const others = current ? usedBy(current) : [];
  const wholeItems = items.filter((i) => !i.parentId);

  return (
    <Stack gap={5}>
      <Card border padding={4} radius={2} tone={!syncOn ? "default" : linkedId ? "positive" : "caution"}>
        <Stack gap={4}>
          <Flex align="center" gap={3} justify="space-between">
            <Text as="label" htmlFor={`toast-${value?._key}`} size={1} weight="semibold">
              {syncOn ? "Syncs with Toast item" : "Toast item (sync is off)"}
            </Text>
            <Button
              disabled={refreshing}
              fontSize={1}
              mode="ghost"
              onClick={refresh}
              padding={2}
              text={refreshing ? "Refreshing…" : "Refresh from Toast"}
            />
          </Flex>
          <Select
            disabled={readOnly || !data}
            id={`toast-${value?._key}`}
            onChange={pick}
            value={current?._key || (linkedId ? "missing" : "")}
          >
            <option value="">No Toast item (stock is set by hand here)</option>
            {linkedId && !current && (
              <option value="missing">{data ? `${value.toastName || linkedId} (no longer in Toast)` : "Loading…"}</option>
            )}
            {wholeItems.map((item) => {
              const sizes = items.filter((i) => i.parentId === item.id);
              const name = `${item.item}${item.price != null ? ` ($${item.price})` : ""}`;
              return (
                <optgroup key={item._key} label={name}>
                  {[item, ...sizes].map((row) => {
                    const used = usedBy(row);
                    return (
                      <option key={row._key} value={row._key}>
                        {[
                          row.size ? toastName(row) : sizes.length ? `${row.item} (whole item)` : row.item,
                          stockText(rowStock(row, items)),
                          shared.has(row.id) && "shared with other Toast items",
                          used.length > 0 && `used by ${used.join(", ")}`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </option>
                    );
                  })}
                </optgroup>
              );
            })}
          </Select>
          <Text muted size={1}>
            {!syncOn
              ? "Set the stock below by hand. This match is kept for when \"Sync stock with Toast\" is turned on for this item."
              : linkedId
              ? "The stock below comes from Toast. To change it, change the count in Toast."
              : "Pick the matching item and size from Toast's Merch menu. New in Toast? Press Refresh first."}
          </Text>
          {syncOn && current && rowStock(current, items) == null && (
            <Text size={1}>Toast has no count for this one. Enter a number for it in Toast, or the stock won&apos;t update.</Text>
          )}
          {syncOn && others.length > 0 && (
            <Text size={1}>Also linked to {others.join(", ")}. They share one count, so each should have its own.</Text>
          )}
          {error && <Text size={1}>{error}</Text>}
        </Stack>
      </Card>
      {renderDefault(props)}
    </Stack>
  );
}
