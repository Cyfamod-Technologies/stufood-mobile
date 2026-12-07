import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, ScrollView, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActionBar } from "~/components/ui/action-bar";
import { BottomSheet } from "~/components/ui/bottom-sheet";
import { Button } from "~/components/ui/button";
import { CartBar } from "~/components/ui/cart-bar";
import { Chip } from "~/components/ui/chip";
import { EmptyState } from "~/components/ui/empty-state";
import { Notice } from "~/components/ui/notice";
import { RoundIconButton } from "~/components/ui/round-icon-button";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { formatNaira } from "~/lib/utils/format";
import { PlateItemRow } from "../components/plate-parts";
import { useDraftStore } from "../draft-store";
import { usePlateConfig } from "../hooks";
import { countItems, plateTotal } from "../utils";

function BuilderSkeleton() {
  return (
    <View className="gap-1">
      {[0, 1, 2, 3, 4].map((i) => (
        <View key={i} className="flex-row items-center gap-3 py-3">
          <Skeleton className="h-16 w-16 rounded-[14px]" />
          <View className="flex-1 gap-2">
            <Skeleton className="h-4 w-1/2 rounded-md" />
            <Skeleton className="h-3 w-1/3 rounded-md" />
          </View>
        </View>
      ))}
    </View>
  );
}

// Build your plate (board "Builder"): the shop's single items grouped by
// category with photo and price, the running total in a floating bar and
// "Review plate". Picks are saved per shop as a draft while building; closing
// with items asks what to do with them. States: loading, error with Retry,
// empty plate, an item that sold out while building, and a closed shop.
export function BuilderScreen() {
  const insets = useSafeAreaInsets();
  const { vendorId: vendorParam } = useLocalSearchParams<{
    vendorId: string;
  }>();
  const vendorId = Number(vendorParam);
  const config = usePlateConfig(vendorId);
  const draft = useDraftStore((s) => s.drafts[vendorId]);
  const flagged = useDraftStore((s) => s.flagged[vendorId]);
  const setQuantity = useDraftStore((s) => s.setQuantity);
  const clearDraft = useDraftStore((s) => s.clear);
  const hydrate = useDraftStore((s) => s.hydrate);
  const [leaving, setLeaving] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const offsets = useRef<Record<string, number>>({});

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const data = config.data;
  const quantities = draft?.quantities ?? {};
  const count = countItems(quantities);
  const total = data ? plateTotal(quantities, data.items) : 0;
  const soldOutPicked = (data?.items ?? []).filter(
    (i) =>
      (quantities[i.id] ?? 0) > 0 && (!i.available || flagged?.includes(i.id)),
  );

  const close = useCallback(() => {
    if (count > 0) setLeaving(true);
    else router.back();
  }, [count]);

  // The Android back button asks the same question as the close button.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (count > 0 && !leaving) {
          setLeaving(true);
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [count, leaving]),
  );

  const jump = (name: string) => {
    setCategory(name);
    const y = offsets.current[name];
    if (y !== undefined)
      scroller.current?.scrollTo({ y: Math.max(0, y - 56), animated: true });
  };

  return (
    <View className="flex-1">
      <ScrollView
        ref={scroller}
        className="flex-1 bg-transparent"
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: 140,
          paddingHorizontal: 20,
          gap: 12,
        }}
        stickyHeaderIndices={[1]}
      >
        <View className="flex-row items-center gap-3">
          <RoundIconButton icon="close" label="Close" onPress={close} />
          <View className="min-w-0 flex-1">
            <Text variant="heading" className="text-lg leading-[22px]">
              Build your plate
            </Text>
            <Text variant="caption" numberOfLines={1}>
              {data?.vendorName ?? ""}
            </Text>
          </View>
        </View>

        {data ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingVertical: 6 }}
            className="grow-0 bg-background"
          >
            {data.categories.map((name) => (
              <Chip
                key={name}
                label={name}
                selected={(category ?? data.categories[0]) === name}
                onPress={() => jump(name)}
              />
            ))}
          </ScrollView>
        ) : (
          <View />
        )}

        {config.isLoading ? (
          <BuilderSkeleton />
        ) : config.isError || !data ? (
          <EmptyState
            kind="error"
            icon="cloud-offline-outline"
            title="Could not load items"
            message="Check your connection and try again."
            actionLabel="Retry"
            onAction={() => void config.refetch()}
          />
        ) : (
          <>
            {!data.isOpen ? (
              <Notice tone="warning" title="Closed right now">
                {`${data.opensLabel ?? "Check back later"}. You can look around, but plates cannot be sent.`}
              </Notice>
            ) : null}
            {soldOutPicked.length > 0 ? (
              <Notice
                tone="error"
                title={
                  soldOutPicked.length === 1
                    ? "One item just sold out"
                    : `${soldOutPicked.length} items just sold out`
                }
              >
                {`${soldOutPicked.map((i) => i.name).join(", ")} ${
                  soldOutPicked.length === 1 ? "is" : "are"
                } no longer available. Remove ${
                  soldOutPicked.length === 1 ? "it" : "them"
                } to continue.`}
              </Notice>
            ) : null}
            {data.categories.map((name) => {
              const items = data.items.filter((i) => i.category === name);
              if (items.length === 0) return null;
              return (
                <View
                  key={name}
                  onLayout={(e) => {
                    offsets.current[name] = e.nativeEvent.layout.y;
                  }}
                >
                  <View className="flex-row items-center justify-between py-1.5">
                    <Text variant="heading">{name}</Text>
                    <Text variant="meta" className="font-sans-semibold">
                      {`${items.length} ${items.length === 1 ? "item" : "items"}`}
                    </Text>
                  </View>
                  {items.map((item) => (
                    <PlateItemRow
                      key={item.id}
                      item={item}
                      quantity={quantities[item.id] ?? 0}
                      flagged={flagged?.includes(item.id)}
                      onChange={(q) => setQuantity(vendorId, item.id, q)}
                    />
                  ))}
                </View>
              );
            })}
          </>
        )}
      </ScrollView>

      {data ? (
        count === 0 ? (
          <View className="absolute bottom-0 left-0 right-0">
            <ActionBar note="Add at least one item to continue">
              <Button disabled>Your plate is empty</Button>
            </ActionBar>
          </View>
        ) : (
          <View
            pointerEvents="box-none"
            className="absolute left-5 right-5"
            style={{ bottom: Math.max(insets.bottom, 12) + 8 }}
          >
            <CartBar
              summary={`${count} ${count === 1 ? "item" : "items"} · ${formatNaira(total)}`}
              actionLabel="Review plate"
              onPress={() =>
                router.push({
                  pathname: "/plate/review",
                  params: { vendorId: String(vendorId) },
                })
              }
            />
          </View>
        )
      ) : null}

      <BottomSheet
        visible={leaving}
        onClose={() => setLeaving(false)}
        title="Discard your plate?"
      >
        <View className="gap-3">
          <Text tone="muted" className="text-[15px] leading-[22px]">
            Your picks are saved as a draft for this shop. Discard them, or keep
            the draft and come back later.
          </Text>
          <Button onPress={() => setLeaving(false)}>Keep building</Button>
          <Button
            variant="destructive"
            onPress={() => {
              clearDraft(vendorId);
              setLeaving(false);
              router.back();
            }}
          >
            Discard
          </Button>
          <Button
            variant="ghost"
            onPress={() => {
              setLeaving(false);
              router.back();
            }}
          >
            Save draft and leave
          </Button>
        </View>
      </BottomSheet>
    </View>
  );
}
