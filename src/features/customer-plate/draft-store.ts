import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import type { PlateDraft } from "./types";

const STORAGE_KEY = "plate_drafts";

interface DraftState {
  /** One unfinished plate per shop. */
  drafts: Record<number, PlateDraft>;
  /** Items the vendor said are unavailable, by shop (not saved). */
  flagged: Record<number, number[]>;
  hydrated: boolean;
  setFlagged: (vendorId: number, itemIds: number[]) => void;
  setQuantity: (vendorId: number, itemId: number, quantity: number) => void;
  replace: (vendorId: number, quantities: Record<number, number>) => void;
  clear: (vendorId: number) => void;
  hydrate: () => Promise<void>;
}

function persist(drafts: Record<number, PlateDraft>) {
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(drafts)).catch(() => {});
}

// Unfinished plates, saved on the device as the customer builds, so leaving the
// builder keeps the picks ("Continue your plate" on that restaurant).
export const useDraftStore = create<DraftState>((set, get) => ({
  drafts: {},
  flagged: {},
  hydrated: false,

  setFlagged: (vendorId, itemIds) =>
    set({ flagged: { ...get().flagged, [vendorId]: itemIds } }),

  setQuantity: (vendorId, itemId, quantity) => {
    const current = get().drafts[vendorId]?.quantities ?? {};
    const quantities = { ...current };
    if (quantity <= 0) delete quantities[itemId];
    else quantities[itemId] = quantity;
    get().replace(vendorId, quantities);
  },

  replace: (vendorId, quantities) => {
    const drafts = { ...get().drafts };
    if (Object.keys(quantities).length === 0) delete drafts[vendorId];
    else drafts[vendorId] = { vendorId, quantities, updatedAt: Date.now() };
    set({ drafts });
    persist(drafts);
  },

  clear: (vendorId) => {
    get().replace(vendorId, {});
    set({ flagged: { ...get().flagged, [vendorId]: [] } });
  },

  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Record<number, PlateDraft>;
        set({ drafts: parsed });
      }
    } catch {
      // Start with no drafts.
    }
    set({ hydrated: true });
  },
}));
