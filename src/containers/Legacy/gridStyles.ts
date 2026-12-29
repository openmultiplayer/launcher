import { legacyColor as color, webStyle } from "./styles";

export const LEGACY_ROW_HEIGHT = 19;

export const legacyGridRow = webStyle({
  display: "grid",
  gridTemplateColumns: [
    "26px",
    "var(--legacy-column-0, minmax(140px, 1fr))",
    "var(--legacy-column-1, 68px)",
    "var(--legacy-column-2, 54px)",
    "var(--legacy-column-3, minmax(95px, 0.42fr))",
    "minmax(75px, 0.31fr)",
  ].join(" "),
});

export const legacyGridCell = {
  minWidth: 0,
  justifyContent: "center",
  overflow: "hidden",
  paddingHorizontal: 5,
  borderEndWidth: 1,
  borderEndColor: color.softEdge,
} as const;
