import FoodService from "~/features/customer-food/api";
import { plateItemImage } from "./images";
import type {
  PlateApi,
  PlateConfig,
  PlateDecline,
  PlateItem,
  PlateRequest,
  SendPlateInput,
} from "./types";
import { PLATE_WINDOW_SECONDS, plateTotal, resolveStatus } from "./utils";

// In-memory stand-in for the plate endpoints (see `api.ts` for the contract it
// imitates). Every vendor gets the same menu of single items. The "vendor" is
// simulated so each end state can be reached while testing:
//   - the note to the vendor contains "ignore": nobody answers, the request
//     expires after 10 minutes (shortened to 40 seconds while testing);
//   - the note contains "decline": declined 8 seconds after sending, with the
//     reason "Item not available" and the first item as the unavailable one;
//   - anything else: accepted 8 seconds after sending.
// A plate that is accepted and not paid for within 10 minutes expires as
// "payment expired". State lives only until the app restarts.

const RESPONSE_DELAY_MS = 8_000;
const IGNORE_EXPIRY_MS = 40_000;
const LATENCY_MS = 250;

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const ITEMS: Omit<PlateItem, "image" | "handlingTags">[] = [
  {
    id: 1,
    name: "Jollof rice",
    category: "Base",
    portion: "1 scoop",
    price: 800,
    maxQuantity: 4,
    available: true,
  },
  {
    id: 2,
    name: "White rice",
    category: "Base",
    portion: "1 scoop",
    price: 700,
    maxQuantity: 4,
    available: true,
  },
  {
    id: 3,
    name: "Ofada rice",
    category: "Base",
    portion: "1 scoop",
    price: 900,
    maxQuantity: 3,
    available: true,
  },
  {
    id: 4,
    name: "Tomato stew",
    category: "Stew or soup",
    portion: "1 scoop",
    price: 500,
    maxQuantity: 3,
    available: true,
  },
  {
    id: 5,
    name: "Egusi soup",
    category: "Stew or soup",
    portion: "1 scoop",
    price: 900,
    maxQuantity: 3,
    available: true,
  },
  {
    id: 6,
    name: "Fried chicken",
    category: "Protein",
    portion: "1 piece",
    price: 1800,
    maxQuantity: 4,
    available: true,
  },
  {
    id: 7,
    name: "Grilled fish",
    category: "Protein",
    portion: "1 piece",
    price: 2200,
    maxQuantity: 2,
    available: true,
  },
  {
    id: 8,
    name: "Goat meat",
    category: "Protein",
    portion: "1 piece",
    price: 700,
    maxQuantity: 6,
    available: false,
  },
  {
    id: 9,
    name: "Fried plantain",
    category: "Sides",
    portion: "1 portion",
    price: 300,
    maxQuantity: 4,
    available: true,
  },
  {
    id: 10,
    name: "Coleslaw",
    category: "Sides",
    portion: "1 portion",
    price: 400,
    maxQuantity: 2,
    available: true,
  },
  {
    id: 11,
    name: "Zobo 500 ml",
    category: "Drinks",
    portion: "1 bottle",
    price: 700,
    maxQuantity: 4,
    available: true,
  },
  {
    id: 12,
    name: "Chapman",
    category: "Drinks",
    portion: "1 glass",
    price: 1200,
    maxQuantity: 4,
    available: true,
  },
];

const TAGS: Record<string, PlateItem["handlingTags"]> = {
  Base: ["hot"],
  "Stew or soup": ["hot", "liquid", "upright"],
  Protein: ["hot"],
  Sides: [],
  Drinks: ["liquid", "upright"],
};

const requests = new Map<number, PlateRequest>();
let nextId = 9001;

function view(request: PlateRequest): PlateRequest {
  const now = Date.now();
  // The simulated vendor answers once its delay has passed.
  const mock = answers.get(request.id);
  if (request.status === "awaiting_vendor" && mock && now >= mock.at) {
    request.status = mock.kind === "accept" ? "awaiting_payment" : "declined";
    if (mock.kind === "accept")
      request.payBy = now + PLATE_WINDOW_SECONDS * 1000;
    else request.decline = mock.decline;
  }
  const status = resolveStatus(request, now);
  if (status !== request.status) request.status = status;
  return { ...request };
}

const answers = new Map<
  number,
  { at: number; kind: "accept" | "decline"; decline: PlateDecline | null }
>();

export const MockPlateService: PlateApi = {
  config: async (vendorId) => {
    await wait(LATENCY_MS);
    const { vendor } = await FoodService.menu(vendorId);
    const items: PlateItem[] = ITEMS.map((i) => ({
      ...i,
      image: plateItemImage(i.name),
      handlingTags: TAGS[i.category] ?? [],
    }));
    const config: PlateConfig = {
      vendorId,
      vendorName: vendor.name,
      vendorLogo: vendor.logo,
      enabled: true,
      isOpen: vendor.isOpen,
      opensLabel: vendor.opensLabel,
      modes: vendor.modes,
      prepMinutes: vendor.prepMinutes,
      categories: ["Base", "Stew or soup", "Protein", "Sides", "Drinks"],
      items,
      rules: { minItems: 1, requiredCategories: ["Base"] },
    };
    return config;
  },

  list: async () => {
    await wait(LATENCY_MS);
    return [...requests.values()].map(view).sort((a, b) => b.sentAt - a.sentAt);
  },

  get: async (id) => {
    await wait(120);
    const request = requests.get(id);
    if (!request) throw new Error("Plate request not found");
    return view(request);
  },

  send: async (input: SendPlateInput) => {
    await wait(LATENCY_MS * 2);
    const config = await MockPlateService.config(input.vendorId);
    const lines = input.lines.flatMap((l) => {
      const item = config.items.find((i) => i.id === l.itemId);
      if (!item || !item.available) {
        throw new Error(`${item?.name ?? "An item"} is no longer available.`);
      }
      return [
        {
          itemId: item.id,
          name: item.name,
          portion: item.portion,
          unitPrice: item.price,
          quantity: l.quantity,
          category: item.category,
        },
      ];
    });
    const now = Date.now();
    const note = input.note.trim();
    const ignore = /ignore/i.test(note);
    const decline = /decline/i.test(note);
    const id = nextId++;
    const first = lines[0]?.name ?? "an item";
    const request: PlateRequest = {
      id,
      vendor: {
        id: config.vendorId,
        name: config.vendorName,
        logo: config.vendorLogo,
      },
      status: "awaiting_vendor",
      lines,
      name: input.name.trim() || "My plate",
      note: note || null,
      mode: input.mode,
      address: null,
      subtotal: plateTotal(
        Object.fromEntries(input.lines.map((l) => [l.itemId, l.quantity])),
        config.items,
      ),
      deliveryFee: input.mode === "delivery" ? 500 : 0,
      sentAt: now,
      respondBy: ignore
        ? now + IGNORE_EXPIRY_MS
        : now + PLATE_WINDOW_SECONDS * 1000,
      payBy: null,
      decline: null,
      payment: null,
      orderId: null,
    };
    if (!ignore) {
      answers.set(id, {
        at: now + RESPONSE_DELAY_MS,
        kind: decline ? "decline" : "accept",
        decline: decline
          ? {
              reason: "Item not available",
              itemNames: [first],
              note: "We will restock tomorrow.",
            }
          : null,
      });
    }
    requests.set(id, request);
    return view(request);
  },

  cancel: async (id) => {
    await wait(LATENCY_MS);
    const request = requests.get(id);
    if (!request) throw new Error("Plate request not found");
    const current = view(request);
    if (current.status !== "awaiting_vendor") {
      throw new Error("The vendor already answered this plate.");
    }
    request.status = "cancelled";
    answers.delete(id);
    return view(request);
  },

  pay: async (id, payment) => {
    await wait(LATENCY_MS * 3);
    const request = requests.get(id);
    if (!request) throw new Error("Plate request not found");
    const current = view(request);
    if (current.status !== "awaiting_payment") {
      throw new Error("This plate can no longer be paid for.");
    }
    request.status = "confirmed";
    request.payment = payment;
    request.orderId = 7000 + id;
    return view(request);
  },
};
