import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";

const STORAGE_KEY = "recent_searches";
const MAX = 6;

interface RecentSearchesState {
  terms: string[];
  hydrated: boolean;
  add: (term: string) => void;
  clear: () => void;
  hydrate: () => Promise<void>;
}

// The last few things the customer searched for, newest first, kept on the
// device (no backend call). Shown as chips under "Recent" before typing.
export const useRecentSearches = create<RecentSearchesState>((set, get) => ({
  terms: [],
  hydrated: false,

  add: (term) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    const terms = [
      clean,
      ...get().terms.filter((t) => t.toLowerCase() !== clean.toLowerCase()),
    ].slice(0, MAX);
    set({ terms });
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(terms)).catch(() => {});
  },

  clear: () => {
    set({ terms: [] });
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
  },

  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          set({
            terms: parsed.filter((t): t is string => typeof t === "string"),
          });
        }
      }
    } catch {
      // Start with an empty list.
    }
    set({ hydrated: true });
  },
}));
