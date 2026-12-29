export const defaultAppearance = {
  light: {
    window: "#F7F8FC",
    dialogSurface: "#FFFFFF",
    edge: "#DCE0EA",
    inputFill: "#EDF0F8",
    controlFill: "#E9ECF5",
    hover: "#EEF0F8",
    selected: "#EAE4FB",
    accent: "#5C44BD",
    warning: "#A53848",
    chartGrid: "#E3E6EF",
    backdrop: "#15192714",
  },
  dark: {
    window: "#191A20",
    dialogSurface: "#1E1F26",
    edge: "#353744",
    inputFill: "#15161B",
    controlFill: "#272933",
    hover: "#2A2C38",
    selected: "#383054",
    accent: "#C2B3FF",
    warning: "#F39BA8",
    chartGrid: "#30323E",
    backdrop: "#08091336",
  },
};

export const defaultSize = {
  gutter: 14,
  control: 32,
  gap: 8,
  radius: 6,
  panelRadius: 10,
  inspectorWidth: 252,
} as const;

export const serverAccents = {
  addInk: "#184332",
  discord: "#5865F2",
  remove: "#C8302F",
  removeIconOnPurple: "#FFD2DA",
  light: {
    selectedRow: "#DCCEFF",
    selectedMetadata: "#4D3E76",
    copyFill: "#E1D2FF",
    copyInk: "#4D329F",
    badgeGlow: "#865DE94D",
    unlocked: "#176741",
    unlockedTint: "#E1F7E8",
    add: "#A2E9BF",
  },
  dark: {
    selectedRow: "#594890",
    selectedMetadata: "#E1D9FF",
    copyFill: "#7356D2",
    copyInk: "#FFFFFF",
    badgeGlow: "#9B7AFF66",
    unlocked: "#7AF1AA",
    unlockedTint: "#7AF1AA1A",
    add: "#7AF1AA",
  },
} as const;
