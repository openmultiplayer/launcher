import { create } from "zustand";

export type ListPane = "servers" | "players" | "rules";
export type SideListPane = Exclude<ListPane, "servers">;

interface ServerInfoSelectionState {
  activePane: ListPane;
  sideSelection: { pane: SideListPane; index: number } | null;
  setActivePane: (pane: ListPane) => void;
  selectSideItem: (pane: SideListPane, index: number) => void;
  clearSideSelection: () => void;
}

export const useServerInfoSelection = create<ServerInfoSelectionState>()(
  (set) => ({
    activePane: "servers",
    sideSelection: null,
    setActivePane: (pane) => set({ activePane: pane }),
    selectSideItem: (pane, index) =>
      set({ activePane: pane, sideSelection: { pane, index } }),
    clearSideSelection: () => set({ sideSelection: null }),
  })
);
