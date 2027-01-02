import { StyleSheet, type ViewStyle } from "react-native";
import { defaultAppearance } from "../constants/defaultAppearance";
import { useTheme } from "../states/theme";
import { LegacyView } from "../containers/Legacy/styles";

export const modalBackdropColor = "#16112424";

export default function ModalBackdrop({ color }: { color?: string }) {
  const themeType = useTheme((state) => state.themeType);
  return (
    <LegacyView
      dataSet={{ modalBackdrop: "" }}
      style={[
        styles.backdrop,
        {
          backgroundColor: color ?? defaultAppearance[themeType].backdrop,
        },
      ]}
      aria-hidden
    />
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "fixed" as ViewStyle["position"],
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    pointerEvents: "none",
  },
});
