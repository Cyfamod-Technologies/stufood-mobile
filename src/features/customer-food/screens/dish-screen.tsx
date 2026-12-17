import { useResponsive } from "~/hooks/use-responsive";
import { useState } from "react";
import { Image, Pressable, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActionBar } from "~/components/ui/action-bar";
import { BackButton } from "~/components/ui/back-button";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Dialog } from "~/components/ui/dialog";
import { EmptyState } from "~/components/ui/empty-state";
import { Notice } from "~/components/ui/notice";
import { QuantityStepper } from "~/components/ui/quantity-stepper";
import { RoundIconButton } from "~/components/ui/round-icon-button";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import {
  isDifferentVendor,
  useAddToCart,
} from "~/features/customer-cart/hooks";
import { useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { formatNaira } from "~/lib/utils/format";
import { notifySuccess } from "~/lib/utils/toast";
import { useDish, useMenu, useToggleDishFavourite } from "../hooks";
import { MODE_LABEL } from "../components/vendor-row";
import type { Dish } from "../types";

function ChoiceRow({
  label,
  price,
  selected,
  kind,
  last,
  onPress,
}: {
  label: string;
  price: string;
  selected: boolean;
  kind: "radio" | "check";
  last?: boolean;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={kind === "radio" ? "radio" : "checkbox"}
      accessibilityState={{ selected, checked: selected }}
      className={cn(
        "min-h-12 flex-row items-center gap-3 py-2 active:bg-muted",
      )}
    >
      {kind === "radio" ? (
        <View
          className={cn(
            "h-6 w-6 items-center justify-center rounded-full border-[1.5px]",
            selected ? "border-primary" : "border-control",
          )}
        >
          {selected ? (
            <View className="h-3 w-3 rounded-full bg-primary" />
          ) : null}
        </View>
      ) : (
        <View
          className={cn(
            "h-6 w-6 items-center justify-center rounded-checkbox",
            selected ? "bg-primary" : "border-[1.5px] border-control bg-field",
          )}
        >
          {selected ? (
            <Ionicons
              name="checkmark"
              size={16}
              color={colors["primary-foreground"]}
            />
          ) : null}
        </View>
      )}
      <Text className="min-w-0 flex-1 font-sans-bold text-[15px]">{label}</Text>
      <Text variant="meta" className="font-sans-semibold">
        {price}
      </Text>
    </Pressable>
  );
}

// Dish board: picture, name and price, description, prep time and modes, a Size
// choice, Add-ons and a pinned bar with the quantity stepper and
// "Add to cart · ₦3,300". Sold out, scheduled and closed-vendor dishes explain
// themselves and disable the button.
const HERO = 270;
// Taller on tablets, so the wide photo keeps a sane aspect ratio.
const HERO_TABLET = 380;

export function DishScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const dishQuery = useDish(Number(id));
  const dish = dishQuery.data;

  return (
    <View className="flex-1">
      {dishQuery.isLoading ? (
        <View className="gap-3 px-5" style={{ paddingTop: insets.top + 12 }}>
          <Skeleton className="h-52 rounded-card" />
          <Skeleton className="h-8 rounded-lg" />
          <Skeleton className="h-24 rounded-card" />
        </View>
      ) : dishQuery.isError || !dish ? (
        <View style={{ paddingTop: insets.top + 12 }} className="gap-3 px-5">
          <BackButton />
          <EmptyState
            kind="error"
            icon="cloud-offline-outline"
            title="Couldn't load this dish"
            actionLabel="Retry"
            onAction={() => void dishQuery.refetch()}
          />
        </View>
      ) : (
        <DishContent key={dish.id} dish={dish} />
      )}
    </View>
  );
}

function DishContent({ dish }: { dish: Dish }) {
  const insets = useSafeAreaInsets();
  const hero = useResponsive().isTablet ? HERO_TABLET : HERO;
  const colors = useThemeColors();
  const favourite = useToggleDishFavourite();
  const add = useAddToCart();
  const menu = useMenu(dish.vendorId);
  const [sizeId, setSizeId] = useState<string | null>(
    dish.sizes[0]?.id ?? null,
  );
  const [addOnIds, setAddOnIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [otherVendor, setOtherVendor] = useState<string | null>(null);

  const vendorOpen = menu.data?.vendor.isOpen ?? true;
  const size = dish.sizes.find((s) => s.id === sizeId);
  const base = size ? size.price : dish.price;
  const extras = dish.addOns
    .filter((a) => addOnIds.includes(a.id))
    .reduce((sum, a) => sum + a.price, 0);
  const total = (base + extras) * quantity;
  const blocked =
    dish.status === "sold_out"
      ? "Sold out"
      : dish.status === "scheduled"
        ? "Unavailable right now"
        : !vendorOpen
          ? "Vendor is closed"
          : null;

  const submit = (replace = false) =>
    add.mutate(
      { dishId: dish.id, sizeId, addOnIds, quantity, replace },
      {
        onSuccess: () => {
          notifySuccess({ message: "Added to cart" });
          if (router.canGoBack()) router.back();
        },
        onError: (error) => {
          const other = isDifferentVendor(error);
          if (other) setOtherVendor(other);
        },
      },
    );

  return (
    <>
      <ScrollView
        className="flex-1 bg-transparent"
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View style={{ height: hero }} className="bg-tint-deep">
          {dish.image ? (
            <Image
              source={{ uri: dish.image }}
              resizeMode="cover"
              style={{ width: "100%", height: "100%" }}
            />
          ) : null}
          <View
            style={{ top: insets.top + 12 }}
            className="absolute left-5 right-5 flex-row items-center justify-between"
          >
            <BackButton />
            <RoundIconButton
              icon={dish.isFavourite ? "heart" : "heart-outline"}
              iconColor={dish.isFavourite ? colors.destructive : undefined}
              label={
                dish.isFavourite
                  ? "Remove from favourites"
                  : "Add to favourites"
              }
              onPress={() =>
                favourite.mutate({ id: dish.id, isFavourite: dish.isFavourite })
              }
            />
          </View>
        </View>

        <View className="gap-4 px-5 pt-5">
          <View className="gap-1.5">
            <View className="flex-row items-start justify-between gap-3">
              <Text
                accessibilityRole="header"
                className="min-w-0 flex-1 font-sans-bold text-[24px] leading-[30px]"
              >
                {dish.name}
              </Text>
              <Text className="font-sans-bold text-[20px] leading-[30px] text-brand-text">
                {formatNaira(dish.sizes[0]?.price ?? dish.price)}
              </Text>
            </View>
            {dish.description ? (
              <Text
                tone="muted"
                className="font-sans-medium text-base leading-6"
              >
                {dish.description}
              </Text>
            ) : null}
            <View className="flex-row flex-wrap gap-1.5 pt-1">
              <Badge label={`${dish.prepMinutes} min prep`} variant="neutral" />
              {dish.modes
                .filter((m) => m !== "dine_in")
                .map((mode) => (
                  <Badge
                    key={mode}
                    label={MODE_LABEL[mode]}
                    variant="default"
                  />
                ))}
            </View>
          </View>

          {dish.status === "sold_out" ? (
            <Notice tone="warning" title="Sold out today">
              Check back tomorrow.
            </Notice>
          ) : dish.status === "scheduled" && dish.availableWindow ? (
            <Notice tone="info" title={`Available ${dish.availableWindow}`}>
              Add it to a cart during that window.
            </Notice>
          ) : null}
          {!vendorOpen ? (
            <Notice tone="warning" title="This vendor is closed">
              Ordering is paused until it opens.
            </Notice>
          ) : null}

          {dish.sizes.length > 0 ? (
            <View className="gap-2.5">
              <Text className="font-sans-bold text-meta tracking-[0.5px] text-muted-foreground">
                SIZE
              </Text>
              <View>
                {dish.sizes.map((s, i) => (
                  <ChoiceRow
                    key={s.id}
                    kind="radio"
                    label={s.label}
                    price={formatNaira(s.price)}
                    selected={sizeId === s.id}
                    last={i === dish.sizes.length - 1}
                    onPress={() => setSizeId(s.id)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {dish.addOns.length > 0 ? (
            <View className="gap-2.5">
              <Text className="font-sans-bold text-meta tracking-[0.5px] text-muted-foreground">
                ADD-ONS
              </Text>
              <View>
                {dish.addOns.map((a, i) => (
                  <ChoiceRow
                    key={a.id}
                    kind="check"
                    label={a.label}
                    price={`+${formatNaira(a.price)}`}
                    selected={addOnIds.includes(a.id)}
                    last={i === dish.addOns.length - 1}
                    onPress={() =>
                      setAddOnIds(
                        addOnIds.includes(a.id)
                          ? addOnIds.filter((x) => x !== a.id)
                          : [...addOnIds, a.id],
                      )
                    }
                  />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <Dialog
        visible={otherVendor !== null}
        onClose={() => setOtherVendor(null)}
        icon="bag-handle-outline"
        title="Start a new cart?"
        message={`Your cart has items from ${otherVendor ?? "another vendor"}. Starting here clears it.`}
        primaryLabel="Start new cart"
        onPrimary={() => {
          setOtherVendor(null);
          submit(true);
        }}
        secondaryLabel="Keep current cart"
        onSecondary={() => setOtherVendor(null)}
      />

      <ActionBar>
        <View className="flex-row items-center gap-3">
          <QuantityStepper value={quantity} onChange={setQuantity} />
          <View className="flex-1">
            <Button
              disabled={Boolean(blocked)}
              loading={add.isPending}
              onPress={() => submit()}
            >
              {blocked ?? `Add to cart · ${formatNaira(total)}`}
            </Button>
          </View>
        </View>
      </ActionBar>
    </>
  );
}
