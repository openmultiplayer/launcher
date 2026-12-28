import { defaultAppearance } from "../constants/defaultAppearance";
import type { ThemeColors } from "../constants/theme";
import { legacyThemeVariables } from "../containers/Legacy/styles";

export type PopupThemeVariables = Record<`--dropdown-${string}`, string>;

export function getPopupThemeVariables(
  themeType: "light" | "dark",
  theme: ThemeColors
): PopupThemeVariables {
  const ui = defaultAppearance[themeType];
  return {
    "--dropdown-hover": ui.hover,
    "--dropdown-surface": ui.dialogSurface,
    "--dropdown-border": ui.edge,
    "--dropdown-text": theme.textPrimary,
    "--dropdown-selected": ui.selected,
    "--dropdown-accent": ui.accent,
    "--dropdown-shadow":
      themeType === "dark" ? "0 10px 28px #00000070" : "0 8px 24px #08091326",
  };
}

export function getLegacyPopupThemeVariables(
  dark: boolean
): PopupThemeVariables {
  const legacy = legacyThemeVariables(dark);
  return {
    "--dropdown-hover": legacy["--legacy-hover"],
    "--dropdown-surface": legacy["--legacy-field"],
    "--dropdown-border": legacy["--legacy-edge"],
    "--dropdown-text": legacy["--legacy-text"],
    "--dropdown-selected": legacy["--legacy-selection"],
    "--dropdown-accent": legacy["--legacy-accent-strong"],
    "--dropdown-shadow": "none",
  };
}
