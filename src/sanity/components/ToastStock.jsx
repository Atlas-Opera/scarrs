"use client";

import { Badge, Box, Button, Card, Container, Flex, Stack, Text } from "@sanity/ui";
import { IntentLink } from "sanity/router";
import { isLinked, rowStock, stockText } from "../toastCatalog";
import { useToast } from "./useToast";

const Row = ({ left, right, badge, tone }) => (
  <Flex align="center" gap={3}>
    <Box flex="none" style={{ width: 110 }}>
      <Text size={1}>{left}</Text>
    </Box>
    <Box flex={1}>
      <Text size={1}>{right}</Text>
    </Box>
    <Badge tone={tone}>{badge}</Badge>
  </Flex>
);

const ProductLink = ({ product, children }) => (
  <IntentLink intent="edit" params={{ id: product._id.replace(/^drafts\./, ""), type: "product" }}>
    {children}
  </IntentLink>
);

// Every item on Toast's Merch menu and the shop size it matches, whether that
// product's sync is on, and any shop sizes that aren't matched.
export function ToastStock() {
  const { data, error, refresh, refreshing } = useToast();
  const items = data?.items || [];
  const sizes = (data?.products || []).flatMap((product) =>
    (product.variants || []).map((v) => ({ ...v, product })),
  );
  const linkedTo = (row) => sizes.filter((s) => isLinked(s, row));
  const sharing = (row) => sizes.filter((s) => s.toastItemId === row.id).length > 1;
  const synced = (data?.products || []).filter((p) => p.toastSync === true);
  const unlinked = sizes.filter((s) => !items.some((i) => isLinked(s, i)));

  return (
    <Box padding={4}>
      <Container width={2}>
        <Stack gap={5}>
          <Flex align="center" gap={3} justify="space-between">
            <Text muted size={1}>
              {data?.updatedAt ? `Last read from Toast ${new Date(data.updatedAt).toLocaleString()}` : "Not read from Toast yet"}
            </Text>
            <Button
              disabled={refreshing}
              mode="ghost"
              onClick={refresh}
              text={refreshing ? "Refreshing…" : "Refresh from Toast"}
            />
          </Flex>
          {error && (
            <Card padding={3} radius={2} tone="critical">
              <Text size={1}>{error}</Text>
            </Card>
          )}

          {data && (
            <Card border padding={4} radius={2} tone={synced.length ? "positive" : "caution"}>
              <Text size={1}>
                {synced.length
                  ? `Sync is on for: ${synced.map((p) => p.title).join(", ")}. Everything else uses the stock set in Sanity.`
                  : "Sync is off for every item. The shop uses the stock set in Sanity. Turn it on per item with \"Sync stock with Toast\" under Price & inventory."}
              </Text>
            </Card>
          )}

          {data && unlinked.length > 0 && (
            <Card border padding={4} radius={2} tone="caution">
              <Stack gap={4}>
                <Text weight="semibold">In the shop, not matched to a Toast item</Text>
                {unlinked.map((s) => (
                  <Row
                    key={`${s.product._id}-${s._key}`}
                    badge={s.toastItemId ? "gone from Toast" : "no match"}
                    left={s.label}
                    right={<ProductLink product={s.product}>{s.product.title}</ProductLink>}
                    tone="caution"
                  />
                ))}
              </Stack>
            </Card>
          )}

          {items
            .filter((i) => !i.parentId)
            .map((item) => {
              const rows = [item, ...items.filter((i) => i.parentId === item.id)];
              const linked = rows.filter((r) => linkedTo(r).length);
              return (
                <Card border key={item._key} padding={4} radius={2}>
                  <Stack gap={4}>
                    <Flex align="center" gap={3} justify="space-between">
                      <Text weight="semibold">
                        {item.item}
                        {item.price != null && ` ($${item.price})`}
                      </Text>
                      {linked.length === 0 && <Badge>not in the shop</Badge>}
                    </Flex>
                    {linked.flatMap((row) =>
                      linkedTo(row).map((s) => {
                        const stock = rowStock(row, items);
                        const on = s.product.toastSync === true;
                        const badge = [
                          on ? null : "sync off",
                          `${on ? "" : "Toast: "}${stockText(stock)}`,
                          sharing(row) ? "shared count" : null,
                        ];
                        return (
                          <Row
                            key={`${s.product._id}-${s._key}`}
                            badge={badge.filter(Boolean).join(" · ")}
                            left={row.size || "Whole item"}
                            right={
                              <>
                                → <ProductLink product={s.product}>{s.product.title}</ProductLink> ({s.label})
                              </>
                            }
                            tone={!on ? "default" : stock == null || sharing(row) ? "caution" : stock === 0 ? "default" : "positive"}
                          />
                        );
                      }),
                    )}
                  </Stack>
                </Card>
              );
            })}
        </Stack>
      </Container>
    </Box>
  );
}
