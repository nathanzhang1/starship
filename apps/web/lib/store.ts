import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Season } from "@repo/types";

// ─── Season Store ─────────────────────────────────────────────────────────────

interface SeasonStore {
  activeSeason: Season | null;
  setActiveSeason: (season: Season | null) => void;
}

export const useSeasonStore = create<SeasonStore>()(
  persist(
    (set) => ({
      activeSeason: null,
      setActiveSeason: (season) => set({ activeSeason: season }),
    }),
    { name: "active-season" }
  )
);

// ─── UI Store ─────────────────────────────────────────────────────────────────

interface UIStore {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  logModalOpen: boolean;
  setLogModalOpen: (open: boolean) => void;
}

export const useUIStore = create<UIStore>((set) => ({
  sidebarCollapsed: false,
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  logModalOpen: false,
  setLogModalOpen: (open) => set({ logModalOpen: open }),
}));
