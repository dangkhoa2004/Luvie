import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Transient and preference UI state only. Persisted personal data lives in the data file and is
 * read through TanStack Query; it is never duplicated here.
 */
interface UiState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    }),
    { name: "luvie-ui", partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed }) },
  ),
);
