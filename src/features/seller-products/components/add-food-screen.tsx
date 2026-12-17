import { useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, Image, Keyboard, View } from "react-native";
import { useRouter } from "expo-router";
import {
  Controller,
  useForm,
  useWatch,
  type FieldErrors,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormField } from "~/components/forms/form-field";
import { QueryErrorState } from "~/components/query-error-state";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import { Chip } from "~/components/ui/chip";
import {
  HANDLING_TAG_INFO,
  type HandlingTagKey,
} from "~/components/ui/handling-tag";
import { Notice } from "~/components/ui/notice";
import { StepProgress } from "~/components/ui/step-progress";
import { Text } from "~/components/ui/text";
import { Toggle } from "~/components/ui/toggle";
import { PhotoPicker } from "~/features/seller-uploads/components/photo-picker";
import { usePhotoUploads } from "~/features/seller-uploads/hooks";
import { formatNaira } from "~/lib/utils/format";
import { notifySuccess } from "~/lib/utils/toast";
import { DAYS, DELIVERY_OPTIONS } from "../constants";
import { applyServerErrors, getValidationErrors } from "../errors";
import {
  useCreateProduct,
  useProductCategories,
  useProductForEdit,
  useUpdateProduct,
} from "../hooks";
import {
  FOOD_DEFAULT_VALUES,
  FOOD_STEP_FIELDS,
  foodSchema,
  type FoodFormValues,
  type FoodStep,
} from "../schemas";
import type { PrepTimeUnit, StockMode } from "../types";
import {
  buildFoodPayload,
  buildFoodUpdatePayload,
  defaultHandlingTags,
  existingPhotos,
  hasVariants,
  toFoodFormValues,
} from "../utils";
import { CategoryField } from "./category-field";
import { Chip as DayChip } from "./chip";
import { FormScreen } from "./form-screen";
import {
  PillSegmentedControl,
  type PillSegmentOption,
} from "./pill-segmented-control";
import { TimeField } from "./time-field";

/** Server validation keys -> form fields (`*` = any array index). */
const FIELD_MAP = {
  name: "name",
  category_ids: "category_id",
  category_id: "category_id",
  unit_price: "unit_price",
  unit: "unit",
  current_stock: "current_stock",
  "food_meta.short_description": "short_description",
  "food_meta.delivery_options": "delivery_options",
  "food_meta.delivery_options.*": "delivery_options",
  "food_meta.prep_time_value": "prep_time_value",
  "food_meta.prep_time_unit": "prep_time_unit",
  "food_meta.stock_mode": "stock_mode",
  "food_meta.availability_mode": "availability_mode",
  "food_meta.available_days": "available_days",
  "food_meta.available_days.*": "available_days",
  "food_meta.time_slots": "time_from",
  "food_meta.time_slots.*.start": "time_from",
  "food_meta.time_slots.*.end": "time_to",
} as const;

const PREP_UNITS: PillSegmentOption<PrepTimeUnit>[] = [
  { value: "minutes", label: "Min" },
  { value: "hours", label: "Hours" },
];
const STOCK_MODES: PillSegmentOption<StockMode>[] = [
  { value: "unlimited", label: "Unlimited" },
  { value: "limited", label: "Limited" },
];

const STEPS: { step: FoodStep; label: string; title: string }[] = [
  { step: 1, label: "Photos", title: "Photos" },
  { step: 2, label: "Details", title: "Name and category" },
  { step: 3, label: "Price", title: "Price and stock" },
  { step: 4, label: "Availability", title: "Availability" },
  { step: 5, label: "Review", title: "Review" },
];
const LAST_STEP = STEPS.length;

/** The earliest step that owns a failing field, so errors are never hidden. */
function firstStepWithError(errors: FieldErrors<FoodFormValues>): FoodStep {
  const failing = Object.keys(errors);
  const hit = STEPS.find(({ step }) =>
    (FOOD_STEP_FIELDS[step] as readonly string[]).some((f) =>
      failing.includes(f),
    ),
  );
  return hit?.step ?? 2;
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-4 border-b border-divider py-2.5 last:border-b-0">
      <Text variant="meta">{label}</Text>
      <Text className="flex-1 text-right font-sans-bold text-sm leading-5">
        {value}
      </Text>
    </View>
  );
}

// Add food: five steps (Photos, Name and category, Price and stock,
// Availability with handling tags, Review). Sizes and add-ons from the design
// are not offered in the app (the API stores them as display configuration
// only, and an edit keeps what the website set).
//
// With `productId` the same steps edit an existing item: it is loaded from
// GET /seller/products/edit/{id} and saved with POST
// /seller/products/update/{id}.
export function AddFoodScreen({
  productId = null,
  fromHome = false,
}: {
  productId?: number | null;
  /** Opened from Home's quick action (pushed into the Menu tab's stack). */
  fromHome?: boolean;
}) {
  const router = useRouter();
  const editing = productId !== null;
  const uploads = usePhotoUploads();
  const categories = useProductCategories();
  const existing = useProductForEdit(productId);
  const { mutate: createFood, isPending: creating } = useCreateProduct();
  const { mutate: updateFood, isPending: updating } = useUpdateProduct();
  const isPending = creating || updating;
  const loaded = useRef(false);
  const [step, setStep] = useState<FoodStep>(1);
  const [serverNotice, setServerNotice] = useState<string[]>([]);
  // Once the vendor edits the tags themselves, a category change leaves them be.
  const tagsEdited = useRef(false);

  const {
    control,
    handleSubmit,
    setError,
    trigger,
    setValue,
    reset,
    getValues,
  } = useForm<FoodFormValues>({
    resolver: zodResolver(foodSchema),
    defaultValues: FOOD_DEFAULT_VALUES,
  });

  // Edit: fill the form and the photo picker once the item has loaded.
  const { seed } = uploads;
  useEffect(() => {
    if (!existing.data || loaded.current) return;
    loaded.current = true;
    // The saved handling tags are the vendor's choice: the category/name
    // defaults below must never overwrite them on Edit.
    tagsEdited.current = true;
    reset(toFoodFormValues(existing.data));
    seed(existingPhotos(existing.data));
  }, [existing.data, reset, seed]);

  const stockMode = useWatch({ control, name: "stock_mode" });
  const availabilityMode = useWatch({ control, name: "availability_mode" });
  const handlingTags = useWatch({ control, name: "handling_tags" });
  const categoryId = useWatch({ control, name: "category_id" });
  const dishName = useWatch({ control, name: "name" });
  const blockedByPhotos = uploads.isUploading || uploads.hasFailed;

  const categoryName = useMemo(
    () => categories.data?.find((c) => String(c.id) === categoryId)?.name,
    [categories.data, categoryId],
  );

  // Pre-fill the handling tags from the category and the dish name until the
  // vendor edits them. The name matters while there is one broad "Food"
  // category: "Zobo" or "Pepper Soup" must not default to plain Hot.
  useEffect(() => {
    if (!categoryName || tagsEdited.current) return;
    setValue(
      "handling_tags",
      defaultHandlingTags(`${dishName ?? ""} ${categoryName}`),
    );
  }, [categoryName, dishName, setValue]);

  const fill =
    process.env.EXPO_PUBLIC_DEMO_MODE === "true"
      ? () => {
          const samples =
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            require("~/demo/samples") as typeof import("~/demo/samples");
          tagsEdited.current = true;
          reset(samples.foodSample());
          if (uploads.photos.length === 0) void uploads.pickFromLibrary();
        }
      : undefined;

  const goBack = () => {
    if (step > 1) setStep((step - 1) as FoodStep);
    else if (fromHome) {
      // Pop this screen off the Menu stack too, or the Menu tab would still
      // show Add dish next time (F-067).
      router.dismissTo("/menu");
      router.navigate("/");
    } else router.back();
  };

  // Android back steps back through the form instead of leaving it.
  useEffect(() => {
    if (step === 1) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setStep((current) => Math.max(1, current - 1) as FoodStep);
      return true;
    });
    return () => sub.remove();
  }, [step]);

  const goNext = async () => {
    if (step === 1 && uploads.isUploading) return;
    const fields = FOOD_STEP_FIELDS[step];
    if (fields.length === 0 || (await trigger([...fields]))) {
      setStep((step + 1) as FoodStep);
    } else {
      // The errors sit under the fields; with the keyboard up they were
      // hidden behind it (F-044). Close it so the vendor sees what's wrong.
      Keyboard.dismiss();
    }
  };

  const onSubmit = handleSubmit(
    (values) => {
      if (blockedByPhotos) return;
      setServerNotice([]);
      const onError = (error: unknown) => {
        const errors = getValidationErrors(error);
        if (!errors) return;
        const { mapped, unmapped } = applyServerErrors<FoodFormValues>(
          errors,
          FIELD_MAP,
          setError,
        );
        setServerNotice(unmapped);
        const owner = STEPS.find(({ step: s }) =>
          (FOOD_STEP_FIELDS[s] as readonly string[]).some((f) =>
            mapped.includes(f as (typeof mapped)[number]),
          ),
        );
        if (owner) setStep(owner.step);
      };
      if (editing && existing.data) {
        updateFood(
          {
            id: existing.data.id,
            payload: buildFoodUpdatePayload(
              values,
              uploads.uploadedIds,
              existing.data,
            ),
          },
          {
            onSuccess: (message) => {
              notifySuccess({ message: message || "Dish updated" });
              router.back();
            },
            onError,
          },
        );
        return;
      }
      createFood(buildFoodPayload(values, uploads.uploadedIds), {
        onSuccess: () => router.replace("/menu/saved"),
        onError,
      });
    },
    (errors) => {
      Keyboard.dismiss();
      setStep(firstStepWithError(errors));
    },
  );

  const toggleTag = (tag: HandlingTagKey) => {
    tagsEdited.current = true;
    const current = getValues("handling_tags");
    setValue(
      "handling_tags",
      current.includes(tag)
        ? current.filter((t) => t !== tag)
        : [...current, tag],
    );
  };

  const photoNotice = uploads.hasFailed ? (
    <Notice tone="warning" title="A photo didn't upload">
      Retry it or remove it to save your dish.
    </Notice>
  ) : null;

  const serverNoticeView =
    serverNotice.length > 0 ? (
      <Notice tone="error" title="We couldn't save this dish">
        {serverNotice.join("\n")}
      </Notice>
    ) : null;

  const meta = STEPS[step - 1];
  const values = getValues();
  const last = step === LAST_STEP;
  const title = editing ? "Edit dish" : "Add dish";

  if (editing && !existing.data) {
    return (
      <FormScreen title={title} footer={null}>
        {existing.isError ? (
          <QueryErrorState
            what="this dish"
            onRetry={() => void existing.refetch()}
          />
        ) : (
          <Text tone="muted">Loading…</Text>
        )}
      </FormScreen>
    );
  }

  if (editing && existing.data && hasVariants(existing.data)) {
    return (
      <FormScreen title={title} footer={null}>
        <Notice tone="info" title="Edit this dish on the website">
          It has options (sizes or colours with their own stock) that the app
          cannot change yet.
        </Notice>
      </FormScreen>
    );
  }

  return (
    <FormScreen
      key={`step-${step}`}
      title={title}
      demoFill={editing ? undefined : fill}
      onBack={goBack}
      footer={
        last ? (
          <Button
            onPress={() => void onSubmit()}
            loading={isPending}
            disabled={blockedByPhotos}
          >
            {editing ? "Save changes" : "Save dish"}
          </Button>
        ) : (
          <Button
            onPress={() => void goNext()}
            disabled={step === 1 && uploads.isUploading}
          >
            Next
          </Button>
        )
      }
    >
      <StepProgress step={step} total={LAST_STEP} label={meta.label} />
      <Text variant="title" accessibilityRole="header">
        {meta.title}
      </Text>
      {serverNoticeView}
      {photoNotice}

      {step === 1 ? (
        <>
          <PhotoPicker uploads={uploads} label="" size="xl" />
        </>
      ) : null}

      {step === 2 ? (
        <>
          <FormField
            control={control}
            name="name"
            label="Dish name"
            placeholder="Jollof rice & chicken"
            maxLength={200}
          />
          <Controller
            control={control}
            name="category_id"
            render={({ field, fieldState }) => (
              <CategoryField
                label="Category"
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
          <FormField
            control={control}
            name="short_description"
            label="Description"
            placeholder="What's in it, portion size, spice level…"
            maxLength={255}
            multiline
            textAlignVertical="top"
            className="min-h-[96px]"
          />
        </>
      ) : null}

      {step === 3 ? (
        <>
          <View className="flex-row gap-3">
            <FormField
              control={control}
              name="unit_price"
              type="number"
              label="Price (₦)"
              placeholder="0"
              keyboardType="decimal-pad"
              containerClassName="flex-1"
            />
            <FormField
              control={control}
              name="unit"
              label="Serving unit"
              placeholder="Plate, Bowl, Pack"
              autoCapitalize="words"
              maxLength={20}
              containerClassName="flex-1"
            />
          </View>
          <View className="gap-1.5">
            <Text variant="label">Stock</Text>
            <PillSegmentedControl
              options={STOCK_MODES}
              value={stockMode}
              accessibilityLabel="Stock"
              onChange={(value) =>
                setValue("stock_mode", value, { shouldValidate: true })
              }
            />
          </View>
          {stockMode === "limited" ? (
            <FormField
              control={control}
              name="current_stock"
              type="number"
              label="Quantity available"
              placeholder="0"
              keyboardType="number-pad"
              hint="Marked sold out automatically when it reaches 0."
            />
          ) : null}
        </>
      ) : null}

      {step === 4 ? (
        <>
          <View className="flex-row items-end gap-3">
            <FormField
              control={control}
              name="prep_time_value"
              type="number"
              label="Prep time"
              placeholder="15"
              keyboardType="number-pad"
              maxLength={4}
              containerClassName="flex-1"
            />
            <Controller
              control={control}
              name="prep_time_unit"
              render={({ field }) => (
                <View className="flex-1 gap-1.5">
                  <Text variant="label">Unit</Text>
                  <PillSegmentedControl
                    options={PREP_UNITS}
                    value={field.value}
                    onChange={field.onChange}
                    accessibilityLabel="Prep time unit"
                  />
                </View>
              )}
            />
          </View>

          <View className="min-h-11 flex-row items-center justify-between">
            <Text variant="heading" className="text-[15px]">
              Available all day
            </Text>
            <Toggle
              value={availabilityMode === "always"}
              label="Available all day"
              onValueChange={(on) =>
                setValue("availability_mode", on ? "always" : "scheduled", {
                  shouldValidate: true,
                })
              }
            />
          </View>
          {availabilityMode === "scheduled" ? (
            <>
              <Controller
                control={control}
                name="available_days"
                render={({ field, fieldState }) => (
                  <View className="gap-1.5">
                    <Text variant="label">Days</Text>
                    <View className="flex-row gap-1.5">
                      {DAYS.map((day) => {
                        const selected = field.value.includes(day.value);
                        return (
                          <DayChip
                            key={day.value}
                            label={day.short}
                            accessibilityLabel={day.long}
                            shape="square"
                            grow
                            role="checkbox"
                            selected={selected}
                            onPress={() =>
                              field.onChange(
                                selected
                                  ? field.value.filter((d) => d !== day.value)
                                  : [...field.value, day.value],
                              )
                            }
                          />
                        );
                      })}
                    </View>
                    {fieldState.error ? (
                      <Text className="font-sans-medium text-xs text-destructive-text">
                        {fieldState.error.message}
                      </Text>
                    ) : null}
                  </View>
                )}
              />
              <View className="flex-row gap-3">
                <TimeField control={control} name="time_from" label="From" />
                <TimeField control={control} name="time_to" label="To" />
              </View>
            </>
          ) : null}

          <Controller
            control={control}
            name="delivery_options"
            render={({ field, fieldState }) => (
              <View className="gap-2.5">
                <Text variant="label">Fulfilment</Text>
                {DELIVERY_OPTIONS.map((option) => {
                  const selected = field.value.includes(option.value);
                  const toggle = () =>
                    field.onChange(
                      selected
                        ? field.value.filter((v) => v !== option.value)
                        : [...field.value, option.value],
                    );
                  return (
                    <View
                      key={option.value}
                      className="min-h-8 flex-row items-center gap-3"
                    >
                      <Checkbox checked={selected} onCheckedChange={toggle} />
                      <Text
                        onPress={toggle}
                        className="font-sans-semibold text-[15px]"
                      >
                        {option.label}
                      </Text>
                    </View>
                  );
                })}
                {fieldState.error ? (
                  <Text className="font-sans-medium text-xs text-destructive-text">
                    {fieldState.error.message}
                  </Text>
                ) : null}
              </View>
            )}
          />

          <View className="gap-2">
            <Text variant="label">Handling tags</Text>
            <View className="flex-row flex-wrap gap-2">
              {(Object.keys(HANDLING_TAG_INFO) as HandlingTagKey[]).map(
                (tag) => (
                  <Chip
                    key={tag}
                    label={HANDLING_TAG_INFO[tag].label}
                    icon={HANDLING_TAG_INFO[tag].icon}
                    selected={handlingTags.includes(tag)}
                    onPress={() => toggleTag(tag)}
                  />
                ),
              )}
            </View>
            <Text variant="caption">
              Pre-filled from the category. Soups and drinks default to Liquid
              and Keep upright. Riders see these.
            </Text>
          </View>

          <Controller
            control={control}
            name="sold_out"
            render={({ field }) => (
              <Card className="min-h-16 flex-row items-center gap-3 px-4 py-2.5">
                <View className="flex-1">
                  <Text variant="heading" className="text-base">
                    Mark as sold out
                  </Text>
                  <Text variant="meta">
                    Hides it from customers until you turn it off
                  </Text>
                </View>
                <Toggle
                  value={field.value}
                  onValueChange={field.onChange}
                  label="Mark as sold out"
                />
              </Card>
            )}
          />
        </>
      ) : null}

      {step === 5 ? (
        <>
          <Card className="flex-row gap-3 p-3">
            {/* The cover photo, as customers will see it in lists. */}
            {uploads.photos[0] ? (
              <Image
                source={{ uri: uploads.photos[0].uri }}
                accessibilityIgnoresInvertColors
                className="h-16 w-16 rounded-tile bg-muted"
              />
            ) : null}
            <View className="min-w-0 flex-1 gap-0.5">
              <Text variant="heading" numberOfLines={2}>
                {values.name || "Untitled dish"}
              </Text>
              <Text className="font-sans-bold text-[15px] text-brand-text">
                {formatNaira(Number(values.unit_price) || 0)} /{" "}
                {values.unit || "unit"}
              </Text>
              <Text variant="meta" numberOfLines={2}>
                {[
                  categoryName,
                  `Prep ${values.prep_time_value || "0"} ${values.prep_time_unit === "hours" ? "h" : "min"}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
          </Card>
          {values.short_description ? (
            <Card className="gap-1 p-3">
              <Text variant="meta">Description</Text>
              <Text>{values.short_description}</Text>
            </Card>
          ) : null}
          <Card className="px-3.5 py-1">
            <ReviewRow
              label="Photos"
              value={`${uploads.uploadedIds.length} added`}
            />
            <ReviewRow
              label="Stock"
              value={
                values.stock_mode === "limited"
                  ? `${values.current_stock || 0} available`
                  : "Unlimited"
              }
            />
            <ReviewRow
              label="Availability"
              value={
                values.availability_mode === "scheduled"
                  ? `${values.time_from} to ${values.time_to}`
                  : "All day"
              }
            />
            <ReviewRow
              label="Fulfilment"
              value={
                values.delivery_options
                  .map(
                    (o) => DELIVERY_OPTIONS.find((d) => d.value === o)?.label,
                  )
                  .filter(Boolean)
                  .join(", ") || "None"
              }
            />
            <ReviewRow
              label="Handling"
              value={
                values.handling_tags
                  .map((t) => HANDLING_TAG_INFO[t].label)
                  .join(", ") || "None"
              }
            />
          </Card>
        </>
      ) : null}
    </FormScreen>
  );
}
