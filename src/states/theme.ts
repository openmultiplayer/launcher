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
export type ThemeType = "light" | "dark";
export type ColorMode = ThemeType | "system";
type ThemePreferences = { layout: Layout; themePreference: ColorMode };

interface ThemeState extends ThemePreferences {
  theme: ThemeColors;
  themeType: ThemeType;
  isLegacy: boolean;
  setTheme: (mode: ColorMode) => void;
  setLayout: (layout: Layout) => void;
  cycleTheme: () => void;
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

function isColorMode(value: unknown): value is ColorMode {
  return value === "light" || value === "dark" || value === "system";
}

function systemTheme(): ThemeType {
  if (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  )
    return "dark";
  return "light";
}

function readPreferences(value: unknown): ThemePreferences {
  const saved = value as
    | (Partial<ThemePreferences> & { themeType?: unknown })
    | null;
  const savedMode = saved?.themePreference ?? saved?.themeType;
  return {
    layout: saved?.layout === "samp-legacy" ? "samp-legacy" : "default",
    themePreference: isColorMode(savedMode) ? savedMode : "system",
  };
}

function nextThemePreference(mode: ColorMode): ColorMode {
  return mode === "system" ? "light" : mode === "light" ? "dark" : "system";
}

function resolveAppearance(layout: Layout, themePreference: ColorMode) {
  const isLegacy = !IN_GAME && layout === "samp-legacy";
  const themeType = themePreference === "system" ? systemTheme() : themePreference;
  const colors = isLegacy
    ? { light: legacyLightColors, dark: legacyDarkColors }
    : { light: lightThemeColors, dark: darkThemeColors };

  return {
    layout,
    themePreference,
    themeType,
    isLegacy,
    theme: colors[themeType],
  };
}

const useTheme = create<ThemeState>()(
  persist(
    (set, get) => ({
      ...resolveAppearance("default", "system"),
      setTheme: (mode) => {
        if (mode !== get().themePreference)
          set(resolveAppearance(get().layout, mode));
      },
      setLayout: (layout) => {
        if (layout !== get().layout)
          set(resolveAppearance(layout, get().themePreference));
      },
      cycleTheme: () => {
        set(
          resolveAppearance(
            get().layout,
            nextThemePreference(get().themePreference)
          )
        );
      },
    }),
    {
      name: "theme-storage",
      version: 2,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ layout, themePreference }) => ({
        layout,
        themePreference,
      }),
      migrate: readPreferences,
      merge: (saved, state) => {
        const { layout, themePreference } = readPreferences(saved);
        return { ...state, ...resolveAppearance(layout, themePreference) };
      },
    }
  )
);

if (
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function"
) {
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener(
    "change",
    () => {
      const state = useTheme.getState();
      if (state.themePreference === "system")
        useTheme.setState(resolveAppearance(state.layout, "system"));
    }
  );
}

export { useTheme };
