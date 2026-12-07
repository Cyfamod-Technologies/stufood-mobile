import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";

const STORAGE_KEY = "rider_seen_assignments";

interface SeenState {
  /** Ids of deliveries the rider already opened. */
  ids: number[];
  hydrated: boolean;
  markSeen: (id: number) => void;
  hydrate: () => Promise<void>;
}

// Which assigned deliveries the rider has already looked at, so Home only
// raises the "New delivery" alert for one that is really new.
export const useSeenAssignments = create<SeenState>((set, get) => ({
  ids: [],
  hydrated: false,

  markSeen: (id) => {
    if (get().ids.includes(id)) return;
    const ids = [...get().ids, id].slice(-100);
    set({ ids });
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(ids)).catch(() => {});
  },

  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed: unknown = saved ? JSON.parse(saved) : [];
      if (Array.isArray(parsed)) {
        set({ ids: parsed.filter((n): n is number => typeof n === "number") });
      }
    } catch {
      // Treat everything as new.
    }
    set({ hydrated: true });
  },
}));
