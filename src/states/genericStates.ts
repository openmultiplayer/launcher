import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { LanguageType } from "../locales";
import { stateStorage } from "../utils/stateStorage";
import { ListType, SearchData } from "../utils/types";

interface GenericTempStates {
  filterMenu: boolean;
  clearFilters: () => void;
  searchData: SearchData;
  listType: ListType;
  showFilterMenu: (show: boolean) => void;
  setSearchData: (key: keyof SearchData, value: any) => void;
  setListType: (type: ListType) => void;
}

const useGenericTempState = create<GenericTempStates>()((set, get) => ({
  filterMenu: false,
  clearFilters: () =>
    set(({ searchData }) => ({
      searchData: {
        ...searchData,
        query: "",
        languages: [],
        nonEmpty: false,
        notFull: false,
        ompOnly: false,
        unpassworded: false,
      },
    })),
  searchData: {
    query: "",
    nonEmpty: false,
    notFull: false,
    ompOnly: false,
    unpassworded: false,
    sortPing: "none",
    sortPlayer: "none",
    sortName: "none",
    sortMode: "none",
    languages: [],
  },
  listType: "favorites",
  showFilterMenu: (show) => set(() => ({ filterMenu: show })),
  setSearchData: (key, value) =>
    set(() => {
      const data = { ...get().searchData };
      // @ts-ignore
      data[key] = value;
      return { searchData: { ...data } };
    }),
  setListType: (type) => set(() => ({ listType: type })),
}));

interface GenericPersistentStates {
  sideLists: boolean;
  legacySideLists: boolean;
  language: LanguageType;
  showSideLists: (show: boolean) => void;
  showLegacySideLists: (show: boolean) => void;
  setLanguage: (lang: LanguageType) => void;
}

const useGenericPersistentState = create<GenericPersistentStates>()(
  persist(
    (set) => ({
      sideLists: true,
      legacySideLists: true,
      language: "en",
      showSideLists: (show: boolean) => set(() => ({ sideLists: show })),
      showLegacySideLists: (show) => set({ legacySideLists: show }),
      setLanguage: (lang) => set(() => ({ language: lang })),
    }),
    {
      name: "generic-state-storage",
      storage: createJSONStorage(() => stateStorage),
    }
  )
);

export { useGenericPersistentState, useGenericTempState };
