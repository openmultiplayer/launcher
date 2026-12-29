import { create } from "zustand";
import { createJSONStorage, persist, StateStorage } from "zustand/middleware";
import { IN_GAME } from "../constants/app";
import {
  ThemeColors,
  darkThemeColors,
  lightThemeColors,
  legacyDarkColors,
  legacyLightColors,
} from "../constants/theme";

export type Layout = "default" | "samp-legacy";
export type ColorMode = "light" | "dark";
type ThemePreferences = { layout: Layout; themeType: ColorMode };

interface ThemeState extends ThemePreferences {
  theme: ThemeColors;
  isLegacy: boolean;
  setTheme: (mode: ColorMode) => void;
  setLayout: (layout: Layout) => void;
}

const safeStorage: StateStorage = {
  getItem(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // The active appearance still works when persistence is unavailable.
    }
  },
  removeItem(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Storage may be disabled.
    }
  },
};

function readPreferences(value: unknown): ThemePreferences {
  const saved = value as Partial<ThemePreferences> | null;
  return {
    layout: saved?.layout === "samp-legacy" ? "samp-legacy" : "default",
    themeType: saved?.themeType === "light" ? "light" : "dark",
  };
}

function resolveAppearance(layout: Layout, themeType: ColorMode) {
  const isLegacy = !IN_GAME && layout === "samp-legacy";
  const colors = isLegacy
    ? { light: legacyLightColors, dark: legacyDarkColors }
    : { light: lightThemeColors, dark: darkThemeColors };

  return { layout, themeType, isLegacy, theme: colors[themeType] };
}

const useTheme = create<ThemeState>()(
  persist(
    (set, get) => ({
      ...resolveAppearance("default", "dark"),
      setTheme: (mode) => {
        if (mode !== get().themeType)
          set(resolveAppearance(get().layout, mode));
      },
      setLayout: (layout) => {
        if (layout !== get().layout)
          set(resolveAppearance(layout, get().themeType));
      },
    }),
    {
      name: "theme-storage",
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ layout, themeType }) => ({ layout, themeType }),
      migrate: readPreferences,
      merge: (saved, state) => {
        const { layout, themeType } = readPreferences(saved);
        return { ...state, ...resolveAppearance(layout, themeType) };
      },
    }
  )
);

export { useTheme };
