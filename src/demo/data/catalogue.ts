import type { DemoImageKey } from "../images";
import { demoImage } from "../images";
import type { DemoListing } from "../types";
import type { FoodMeta } from "~/features/seller-products/types";

type Seed = {
  name: string;
  image: DemoImageKey;
  price: number;
  category: number;
  stock?: number;
  unit?: string;
  published?: boolean;
  featured?: boolean;
  approved?: boolean;
  description?: string;
  food?: FoodMeta;
};

const ALWAYS: FoodMeta = {
  availability_mode: "always",
  stock_mode: "unlimited",
  delivery_options: ["delivery", "pickup"],
  prep_time_value: 20,
  prep_time_unit: "minutes",
  auto_time_based: false,
  auto_stock_based: false,
  manual_override: "auto",
};

const WEEKDAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
] as const;

function food(extra: FoodMeta): FoodMeta {
  return { ...ALWAYS, ...extra };
}

// ---------------------------------------------------------------------------
// Food: the menu of Mama Ngozi's Kitchen, the demo shop.
// ---------------------------------------------------------------------------

const BASE_FOOD: Seed[] = [
  {
    name: "Jollof rice and chicken",
    image: "food/jollof-rice",
    price: 2500,
    category: 51,
    unit: "plate",
    stock: 100,
    description: "Smoky party jollof with a grilled chicken drumstick.",
    food: food({
      short_description: "Smoky party jollof with grilled chicken",
    }),
  },
  {
    name: "Pounded yam and egusi",
    image: "food/pounded-yam-egusi",
    price: 3200,
    category: 52,
    unit: "plate",
    stock: 6,
    description: "Fresh pounded yam with egusi soup and assorted meat.",
    food: food({
      short_description: "Pounded yam, egusi soup and assorted meat",
      availability_mode: "scheduled",
      available_days: [...WEEKDAYS],
      time_slots: [{ start: "12:00", end: "15:00" }],
      stock_mode: "limited",
      auto_time_based: true,
      auto_stock_based: true,
      prep_time_value: 35,
    }),
  },
  {
    name: "Fried rice and plantain",
    image: "food/fried-rice-plantain",
    price: 2800,
    category: 51,
    unit: "plate",
    stock: 0,
    description: "Vegetable fried rice with sweet fried plantain.",
    food: food({
      short_description: "Vegetable fried rice with fried plantain",
      stock_mode: "limited",
      auto_stock_based: true,
    }),
  },
  {
    name: "Chicken suya",
    image: "food/suya",
    price: 2000,
    category: 53,
    unit: "stick",
    stock: 80,
    description: "Spicy grilled suya with sliced onions.",
    food: food({ short_description: "Spicy grilled suya skewers" }),
  },
  {
    name: "Chicken shawarma",
    image: "food/shawarma",
    price: 3500,
    category: 54,
    unit: "wrap",
    stock: 40,
    description: "Loaded chicken shawarma wrap.",
    food: food({
      short_description: "Loaded chicken shawarma",
      delivery_options: ["delivery", "pickup", "dine_in"],
    }),
  },
  {
    name: "Puff puff (10 pieces)",
    image: "food/puff-puff",
    price: 1200,
    category: 54,
    unit: "pack",
    stock: 50,
    published: false,
    food: food({ short_description: "Golden fried puff puff" }),
  },
  {
    name: "Strawberry smoothie",
    image: "food/smoothie",
    price: 1800,
    category: 55,
    unit: "cup",
    stock: 25,
    food: food({
      short_description: "Fresh strawberry and yoghurt smoothie",
      delivery_options: ["pickup", "dine_in"],
      prep_time_value: 10,
    }),
  },
  {
    name: "Meat pie",
    image: "food/meat-pie",
    price: 1000,
    category: 54,
    unit: "piece",
    stock: 70,
    food: food({
      short_description: "Flaky meat pie",
      manual_override: "sold_out",
    }),
  },
];

const MENU: Seed[] = [
  ...BASE_FOOD.slice(0, 5),
  {
    name: "Jollof rice, family tray",
    image: "food/jollof-rice",
    price: 14000,
    category: 51,
    unit: "tray",
    stock: 10,
    food: food({
      short_description: "Feeds four. Order a day ahead.",
      stock_mode: "limited",
      auto_stock_based: true,
      prep_time_value: 2,
      prep_time_unit: "hours",
    }),
  },
  ...BASE_FOOD.slice(5),
  {
    name: "Beef suya, large",
    image: "food/suya",
    price: 3500,
    category: 53,
    unit: "pack",
    stock: 30,
    food: food({ short_description: "Large beef suya with yaji spice" }),
  },
  {
    name: "Chicken pie",
    image: "food/meat-pie",
    price: 1200,
    category: 54,
    unit: "piece",
    stock: 35,
    food: food({ short_description: "Creamy chicken pie" }),
  },
  {
    name: "Mango smoothie",
    image: "food/smoothie",
    price: 1800,
    category: 55,
    unit: "cup",
    stock: 20,
    food: food({ short_description: "Chilled mango smoothie" }),
  },
];

// ---------------------------------------------------------------------------

function toListing(seed: Seed, id: number): DemoListing {
  return {
    id,
    listingType: "food",
    name: seed.name,
    categoryIds: [seed.category],
    unitPrice: seed.price,
    unit: seed.unit ?? "pcs",
    stock: seed.stock ?? 0,
    thumbnail: demoImage(seed.image),
    published: seed.published ?? true,
    featured: seed.featured ?? false,
    approved: seed.approved ?? true,
    description: seed.description ?? "",
    foodMeta: seed.food ?? null,
  };
}

/** The shop's menu, oldest first (the API lists newest first). */
export function buildListings(): DemoListing[] {
  let id = 100;
  return MENU.map((seed) => toListing(seed, id++));
}
