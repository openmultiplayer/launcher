import { create } from "zustand";

export type SettingsTab = "general" | "languages" | "themes" | "advanced";

interface SettingsModalState {
  visible: boolean;
  tab: SettingsTab;
  show: (tab?: SettingsTab) => void;
  hide: () => void;
  setTab: (tab: SettingsTab) => void;
}

const useSettingsModal = create<SettingsModalState>()((set) => ({
  visible: false,
  tab: "general",
  show: (tab) => set((state) => ({ visible: true, tab: tab ?? state.tab })),
  hide: () => set(() => ({ visible: false })),
  setTab: (tab) => set(() => ({ tab })),
}));

export { useSettingsModal };
