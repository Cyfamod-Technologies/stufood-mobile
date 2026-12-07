import { z } from "zod";
import { MAX_QUANTITY_RANGE } from "./constants";

const handlingTag = z.enum([
  "hot",
  "cold",
  "liquid",
  "upright",
  "fragile",
  "heavy",
  "bulky",
  "dry",
]);

export const plateItemSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(80, "Keep it short"),
  category: z.enum(["base", "stew", "protein", "sides", "drinks"]),
  /** Typed as text so "1,800" works; converted on save. */
  price: z
    .string()
    .trim()
    .min(1, "Enter a price")
    .refine(
      (value) => /^\d+(\.\d{1,2})?$/.test(value.replace(/,/g, "")),
      "Enter a valid amount, like 1800",
    )
    .refine(
      (value) => Number(value.replace(/,/g, "")) > 0,
      "Price must be greater than 0",
    ),
  portionLabel: z
    .string()
    .trim()
    .min(1, "Say what one portion is")
    .max(30, "Keep it short"),
  maxQuantity: z
    .number()
    .int()
    .min(MAX_QUANTITY_RANGE.min)
    .max(MAX_QUANTITY_RANGE.max),
  handlingTags: z.array(handlingTag),
  available: z.boolean(),
});

export type PlateItemFormValues = z.infer<typeof plateItemSchema>;

export const PLATE_ITEM_DEFAULTS: PlateItemFormValues = {
  name: "",
  category: "base",
  price: "",
  portionLabel: "1 scoop",
  maxQuantity: 3,
  handlingTags: ["hot"],
  available: true,
};
