import { useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormField } from "~/components/forms/form-field";
import { QueryErrorState } from "~/components/query-error-state";
import { Screen } from "~/components/screen";
import { ActionBar } from "~/components/ui/action-bar";
import { Button } from "~/components/ui/button";
import { Chip } from "~/components/ui/chip";
import { Dialog } from "~/components/ui/dialog";
import {
  HANDLING_TAG_INFO,
  type HandlingTagKey,
} from "~/components/ui/handling-tag";
import { MediaPickerSheet } from "~/components/ui/media-picker-sheet";
import { QuantityStepper } from "~/components/ui/quantity-stepper";
import { ScreenHeader } from "~/components/ui/screen-header";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { Toggle } from "~/components/ui/toggle";
import { UploadTile } from "~/components/ui/upload-tile";
import {
  afterSheetCloses,
  pickImage,
  takePhoto,
} from "~/features/seller-account/pick-image";
import { notifySuccess } from "~/lib/utils/toast";
import { MAX_QUANTITY_RANGE, PLATE_CATEGORIES } from "../constants";
import { useDeletePlateItem, usePlateItems, useSavePlateItem } from "../hooks";
import {
  PLATE_ITEM_DEFAULTS,
  plateItemSchema,
  type PlateItemFormValues,
} from "../schemas";
import type { PlateCategoryKey, PlateItem } from "../types";

/** Handling tags a plate item starts with, by category (vendor can change). */
const CATEGORY_TAGS: Record<PlateCategoryKey, HandlingTagKey[]> = {
  base: ["hot"],
  stew: ["hot", "liquid", "upright"],
  protein: ["hot"],
  sides: ["hot"],
  drinks: ["liquid", "upright"],
};

// Add or edit one plate item (the `id` param edits). Photo, name, category,
// price per portion, portion label, max quantity, handling tags and the
// available switch.
export function PlateItemScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editingId = id ? Number(id) : undefined;
  const items = usePlateItems();
  const existing = useMemo(
    () => items.data?.find((i) => i.id === editingId),
    [items.data, editingId],
  );

  if (editingId !== undefined && items.isPending) {
    return (
      <Screen contentContainerStyle={{ gap: 14 }}>
        <ScreenHeader back title="Edit plate item" />
        <Skeleton className="h-[90px] w-[110px] rounded-field" />
        <Skeleton className="h-[52px] rounded-field" />
        <Skeleton className="h-[52px] rounded-field" />
      </Screen>
    );
  }
  if (editingId !== undefined && (items.isError || !existing)) {
    return (
      <Screen>
        <ScreenHeader back title="Edit plate item" />
        <QueryErrorState what="this item" onRetry={() => items.refetch()} />
      </Screen>
    );
  }
  return <PlateItemForm existing={existing} />;
}

function PlateItemForm({ existing }: { existing?: PlateItem }) {
  const router = useRouter();
  const save = useSavePlateItem();
  const remove = useDeletePlateItem();
  const [photoUri, setPhotoUri] = useState<string | null>(
    existing?.photoUri ?? null,
  );
  const [sheetOpen, setSheetOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { control, handleSubmit, setValue, getValues } =
    useForm<PlateItemFormValues>({
      resolver: zodResolver(plateItemSchema),
      defaultValues: existing
        ? {
            name: existing.name,
            category: existing.category,
            price: String(existing.price),
            portionLabel: existing.portionLabel,
            maxQuantity: existing.maxQuantity,
            handlingTags: existing.handlingTags,
            available: existing.available,
          }
        : PLATE_ITEM_DEFAULTS,
    });

  const choosePhoto = (pick: typeof pickImage) =>
    afterSheetCloses(async () => {
      const picked = await pick({ aspect: [4, 3] });
      if (picked) setPhotoUri(picked.uri);
    });

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      {
        id: existing?.id,
        name: values.name.trim(),
        category: values.category,
        price: Number(values.price.replace(/,/g, "")),
        portionLabel: values.portionLabel.trim(),
        maxQuantity: values.maxQuantity,
        available: values.available,
        // TODO(backend): upload the picture (seller-uploads) and send its id.
        photoUri,
        handlingTags: values.handlingTags,
      },
      {
        onSuccess: () => {
          notifySuccess({
            message: existing ? "Plate item updated" : "Plate item added",
          });
          router.back();
        },
      },
    ),
  );

  return (
    <View className="flex-1">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Screen contentContainerStyle={{ gap: 14, paddingBottom: 24 }}>
          <ScreenHeader
            back
            title={existing ? "Edit plate item" : "Add plate item"}
          />

          <View className="flex-row items-center gap-3">
            <UploadTile
              state={photoUri ? "done" : "empty"}
              uri={photoUri}
              onPress={() => setSheetOpen(true)}
              className="h-[90px] w-[110px]"
            />
            <Text variant="meta" className="flex-1">
              A clear photo of one portion.
            </Text>
          </View>

          <FormField
            control={control}
            name="name"
            label="Name"
            placeholder="Fried chicken"
            maxLength={80}
          />

          <Controller
            control={control}
            name="category"
            render={({ field }) => (
              <View className="gap-2">
                <Text variant="label">Category</Text>
                <View className="flex-row flex-wrap gap-2">
                  {PLATE_CATEGORIES.map((category) => (
                    <Chip
                      key={category.key}
                      label={category.label}
                      selected={field.value === category.key}
                      onPress={() => {
                        field.onChange(category.key);
                        // Re-seed the tags only while they are still the
                        // defaults of the previous category.
                        if (!existing) {
                          setValue("handlingTags", CATEGORY_TAGS[category.key]);
                        }
                      }}
                    />
                  ))}
                </View>
              </View>
            )}
          />

          <View className="flex-row gap-3">
            <FormField
              control={control}
              name="price"
              type="number"
              label="Price per portion"
              placeholder="0"
              keyboardType="decimal-pad"
              containerClassName="flex-1"
            />
            <FormField
              control={control}
              name="portionLabel"
              label="Portion label"
              placeholder="1 scoop"
              maxLength={30}
              containerClassName="flex-1"
            />
          </View>

          <Controller
            control={control}
            name="maxQuantity"
            render={({ field }) => (
              <View className="flex-row items-center justify-between">
                <Text variant="label">Max quantity</Text>
                <QuantityStepper
                  value={field.value}
                  min={MAX_QUANTITY_RANGE.min}
                  max={MAX_QUANTITY_RANGE.max}
                  onChange={field.onChange}
                />
              </View>
            )}
          />

          <Controller
            control={control}
            name="handlingTags"
            render={({ field }) => (
              <View className="gap-2">
                <Text variant="label">Handling tags</Text>
                <View className="flex-row flex-wrap gap-2">
                  {(Object.keys(HANDLING_TAG_INFO) as HandlingTagKey[]).map(
                    (tag) => {
                      const on = field.value.includes(tag);
                      return (
                        <Chip
                          key={tag}
                          label={HANDLING_TAG_INFO[tag].label}
                          icon={HANDLING_TAG_INFO[tag].icon}
                          selected={on}
                          onPress={() =>
                            field.onChange(
                              on
                                ? field.value.filter((t) => t !== tag)
                                : [...field.value, tag],
                            )
                          }
                        />
                      );
                    },
                  )}
                </View>
                <Text variant="caption">
                  Riders see the tags of every item on a plate.
                </Text>
              </View>
            )}
          />

          <Controller
            control={control}
            name="available"
            render={({ field }) => (
              <View className="min-h-11 flex-row items-center justify-between">
                <Text variant="heading" className="text-[15px]">
                  Available
                </Text>
                <Toggle
                  value={field.value}
                  onValueChange={field.onChange}
                  label="Available"
                />
              </View>
            )}
          />

          {existing ? (
            <Button
              variant="ghost"
              size="sm"
              textClassName="text-destructive-text"
              onPress={() => setDeleting(true)}
            >
              Delete item
            </Button>
          ) : null}
        </Screen>
        <ActionBar>
          <Button loading={save.isPending} onPress={() => void onSubmit()}>
            Save item
          </Button>
        </ActionBar>
      </KeyboardAvoidingView>

      <MediaPickerSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onTakePhoto={() => choosePhoto(takePhoto)}
        onChooseLibrary={() => choosePhoto(pickImage)}
      />
      <Dialog
        visible={deleting}
        onClose={() => setDeleting(false)}
        title="Delete this item?"
        message={`${getValues("name") || "This item"} will be removed from Build your own.`}
        icon="trash-outline"
        tone="error"
        destructive
        primaryLabel="Delete"
        primaryLoading={remove.isPending}
        onPrimary={() =>
          existing &&
          remove.mutate(existing.id, {
            onSuccess: () => {
              setDeleting(false);
              router.back();
            },
          })
        }
        secondaryLabel="Keep item"
        onSecondary={() => setDeleting(false)}
      />
    </View>
  );
}
