import { PAY_WINDOW_SECONDS, RESPOND_WINDOW_SECONDS } from "./constants";
import type {
  DeclineInput,
  PlateApi,
  PlateItem,
  PlateItemInput,
  PlateLine,
  PlateRequest,
  PlateSettings,
} from "./types";

// In-memory stand-in for the plate endpoints (`api.ts` lists the real ones).
// State lives for the app session only. Typed against `PlateApi`, so swapping
// in REST changes nothing for the hooks or screens. Time rules are applied
// when reading, the way the backend job will: an unanswered request expires
// after 10 minutes, an unpaid accepted one 10 minutes after acceptance.

const MINUTE = 60_000;
const LATENCY_MS = 350;

const delay = <T>(value: T): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), LATENCY_MS));

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

let items: PlateItem[] = [
  {
    id: 1,
    name: "Jollof rice",
    category: "base",
    price: 800,
    portionLabel: "1 scoop",
    maxQuantity: 5,
    available: true,
    photoUri: null,
    handlingTags: ["hot"],
  },
  {
    id: 2,
    name: "White rice",
    category: "base",
    price: 700,
    portionLabel: "1 scoop",
    maxQuantity: 5,
    available: false,
    photoUri: null,
    handlingTags: ["hot"],
  },
  {
    id: 3,
    name: "Tomato stew",
    category: "stew",
    price: 500,
    portionLabel: "1 scoop",
    maxQuantity: 3,
    available: true,
    photoUri: null,
    handlingTags: ["hot", "liquid", "upright"],
  },
  {
    id: 4,
    name: "Fried chicken",
    category: "protein",
    price: 1800,
    portionLabel: "1 piece",
    maxQuantity: 3,
    available: true,
    photoUri: null,
    handlingTags: ["hot"],
  },
  {
    id: 5,
    name: "Goat meat",
    category: "protein",
    price: 1200,
    portionLabel: "1 piece",
    maxQuantity: 4,
    available: true,
    photoUri: null,
    handlingTags: ["hot"],
  },
  {
    id: 6,
    name: "Fried plantain",
    category: "sides",
    price: 300,
    portionLabel: "1 portion",
    maxQuantity: 4,
    available: true,
    photoUri: null,
    handlingTags: ["hot"],
  },
];
let nextItemId = 7;

let settings: PlateSettings = {
  enabled: true,
  minItems: 2,
  requiredCategories: ["base"],
};

const line = (itemId: number, quantity: number): PlateLine => {
  const item = items.find((i) => i.id === itemId) ?? items[0];
  return {
    itemId: item.id,
    name: item.name,
    portion: item.portionLabel,
    quantity,
    unitPrice: item.price,
    category: item.category,
    photoUri: item.photoUri,
  };
};
const sum = (lines: PlateLine[]) =>
  lines.reduce((total, l) => total + l.unitPrice * l.quantity, 0);

function seedRequests(): PlateRequest[] {
  const now = Date.now();
  const make = (
    id: number,
    partial: Partial<PlateRequest> &
      Pick<PlateRequest, "customerName" | "plateName" | "status" | "lines">,
  ): PlateRequest => ({
    id,
    mode: "delivery",
    note: null,
    total: sum(partial.lines),
    sentAt: now - 2 * MINUTE,
    respondBy: now - 2 * MINUTE + RESPOND_WINDOW_SECONDS * 1000,
    payBy: null,
    updatedAt: now - 2 * MINUTE,
    decline: null,
    orderId: null,
    ...partial,
  });
  return [
    make(901, {
      customerName: "Ada O.",
      plateName: "Ada's lunch",
      note: "Less pepper please.",
      status: "awaiting_vendor",
      lines: [line(1, 2), line(4, 1), line(3, 1)],
      sentAt: now - 90_000,
      respondBy: now - 90_000 + RESPOND_WINDOW_SECONDS * 1000,
      updatedAt: now - 90_000,
    }),
    make(902, {
      customerName: "Tobi B.",
      plateName: "Tobi's plate",
      status: "awaiting_payment",
      lines: [line(1, 1), line(5, 1), line(6, 1)],
      payBy: now + 7 * MINUTE,
      updatedAt: now - 3 * MINUTE,
    }),
    make(903, {
      customerName: "Chidi N.",
      plateName: "Chidi's plate",
      status: "declined",
      lines: [line(1, 1), line(3, 1)],
      sentAt: now - 40 * MINUTE,
      updatedAt: now - 36 * MINUTE,
      decline: {
        reason: "item_unavailable",
        itemIds: [3],
        note: "",
      },
    }),
    make(904, {
      customerName: "Funke A.",
      plateName: "Funke's plate",
      status: "expired",
      lines: [line(1, 1), line(4, 1), line(6, 1)],
      sentAt: now - 3 * 60 * MINUTE,
      respondBy: now - 3 * 60 * MINUTE + RESPOND_WINDOW_SECONDS * 1000,
      updatedAt: now - 3 * 60 * MINUTE + RESPOND_WINDOW_SECONDS * 1000,
    }),
    make(905, {
      customerName: "Sade K.",
      plateName: "Sade's plate",
      status: "cancelled",
      lines: [line(6, 2)],
      sentAt: now - 5 * 60 * MINUTE,
      updatedAt: now - 5 * 60 * MINUTE + 2 * MINUTE,
    }),
  ];
}

let requests: PlateRequest[] = seedRequests();

/** Apply the 10-minute rules to a request (what the backend job will do). */
function settle(request: PlateRequest): PlateRequest {
  const now = Date.now();
  if (request.status === "awaiting_vendor" && request.respondBy <= now) {
    return { ...request, status: "expired", updatedAt: request.respondBy };
  }
  if (
    request.status === "awaiting_payment" &&
    request.payBy !== null &&
    request.payBy <= now
  ) {
    return { ...request, status: "payment_expired", updatedAt: request.payBy };
  }
  return request;
}

function find(id: number): PlateRequest {
  const found = requests.find((r) => r.id === id);
  if (!found) throw new Error("This plate request could not be found.");
  const settled = settle(found);
  requests = requests.map((r) => (r.id === id ? settled : r));
  return settled;
}

function replace(next: PlateRequest): PlateRequest {
  requests = requests.map((r) => (r.id === next.id ? next : r));
  return next;
}

export const mockPlateApi: PlateApi = {
  async listRequests() {
    requests = requests.map(settle);
    return delay(clone([...requests].sort((a, b) => b.sentAt - a.sentAt)));
  },

  async getRequest(id) {
    return delay(clone(find(id)));
  },

  async accept(id) {
    const current = find(id);
    if (current.status !== "awaiting_vendor") {
      throw new Error("This request is no longer waiting for you.");
    }
    const now = Date.now();
    return delay(
      clone(
        replace({
          ...current,
          status: "awaiting_payment",
          payBy: now + PAY_WINDOW_SECONDS * 1000,
          updatedAt: now,
        }),
      ),
    );
  },

  async decline(input: DeclineInput) {
    const current = find(input.id);
    if (current.status !== "awaiting_vendor") {
      throw new Error("This request is no longer waiting for you.");
    }
    // Ticked items are also marked sold out in the Build your own list.
    if (input.reason === "item_unavailable" && input.itemIds.length > 0) {
      items = items.map((item) =>
        input.itemIds.includes(item.id) ? { ...item, available: false } : item,
      );
    }
    return delay(
      clone(
        replace({
          ...current,
          status: "declined",
          updatedAt: Date.now(),
          decline: {
            reason: input.reason,
            itemIds: input.itemIds,
            note: input.note,
          },
        }),
      ),
    );
  },

  async listItems() {
    return delay(clone(items));
  },

  async saveItem(input: PlateItemInput) {
    if (input.id !== undefined) {
      const existing = items.find((i) => i.id === input.id);
      if (!existing) throw new Error("This plate item no longer exists.");
      const next: PlateItem = { ...existing, ...input, id: existing.id };
      items = items.map((i) => (i.id === next.id ? next : i));
      return delay(clone(next));
    }
    const created: PlateItem = { ...input, id: nextItemId++ };
    items = [...items, created];
    return delay(clone(created));
  },

  async setItemAvailable(id, available) {
    const existing = items.find((i) => i.id === id);
    if (!existing) throw new Error("This plate item no longer exists.");
    const next = { ...existing, available };
    items = items.map((i) => (i.id === id ? next : i));
    return delay(clone(next));
  },

  async deleteItem(id) {
    items = items.filter((i) => i.id !== id);
    await delay(undefined);
  },

  async getSettings() {
    return delay(clone(settings));
  },

  async updateSettings(patch) {
    settings = { ...settings, ...patch };
    return delay(clone(settings));
  },
};
