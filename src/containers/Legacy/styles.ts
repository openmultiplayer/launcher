import type {
  ComponentType,
  CSSProperties,
  HTMLAttributes,
  RefAttributes,
} from "react";
import { View, type ViewProps, type ViewStyle } from "react-native";

// React Native Web forwards these DOM props even though React Native's types omit them.
export const webStyle = (style: CSSProperties) => style as ViewStyle;
type WebViewEvents = Pick<
  HTMLAttributes<HTMLDivElement>,
  | "onBlur"
  | "onClick"
  | "onContextMenu"
  | "onFocus"
  | "onKeyDown"
  | "onKeyDownCapture"
  | "onMouseEnter"
  | "onMouseLeave"
  | "onPointerDown"
>;
type WebViewProps = Omit<ViewProps, keyof WebViewEvents | "role"> &
  WebViewEvents &
  Pick<HTMLAttributes<HTMLDivElement>, "role" | "tabIndex"> &
  RefAttributes<HTMLDivElement> & { dataSet?: Record<string, string> };
export const LegacyView = View as unknown as ComponentType<WebViewProps>;

const colors = {
  surface: ["#f0f0f0", "#252a31"],
  field: ["#ffffff", "#191e24"],
  panel: ["#f7f8fa", "#20262e"],
  stripe: ["#efefef", "#282f37"],
  edge: ["#a0a0a0", "#626d7a"],
  softEdge: ["#d8dce2", "#3a434f"],
  text: ["#181b20", "#f0f3f7"],
  quiet: ["#414a56", "#bfcada"],
  accent: ["#1761a3", "#245b9a"],
  accentStrong: ["#194d8b", "#1b477f"],
  selection: ["#0078d7", "#215e9e"],
  hover: ["#dce8f8", "#333c48"],
  caption: ["#e9edf3", "#303843"],
  tab: ["#d7dbe0", "#333c48"],
  focus: ["#397bd0", "#87b9fc"],
  warning: ["#b42318", "#ff99a4"],
};

export const legacyColor = Object.fromEntries(
  Object.keys(colors).map((name) => [name, `var(--legacy-${name})`])
) as Record<keyof typeof colors, string>;

const legacyFont = 'Tahoma, "Segoe UI", sans-serif';
export const legacyText = {
  fontFamily: legacyFont,
  fontSize: 11,
  color: legacyColor.text,
};

export function legacyThemeVariables(dark: boolean) {
  return Object.fromEntries(
    Object.entries(colors).map(([name, shades]) => [
      `--legacy-${name}`,
      shades[dark ? 1 : 0],
    ])
  ) as Record<`--legacy-${string}`, string>;
}

export function legacyThemeStyle(dark: boolean) {
  return webStyle({
    ...legacyText,
    colorScheme: dark ? "dark" : "light",
    cursor: "default",
    userSelect: "none",
    ...legacyThemeVariables(dark),
  });
}

export const legacyInputStyle = {
  ...legacyText,
  minWidth: 0,
  minHeight: 24,
  backgroundColor: legacyColor.field,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: legacyColor.edge,
  borderRadius: 2,
  padding: "2px 6px",
  boxSizing: "border-box",
} satisfies CSSProperties;
