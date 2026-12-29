import { StyleSheet, View, type ViewStyle } from "react-native";
import { defaultAppearance } from "../constants/defaultAppearance";
import { useTheme } from "../states/theme";

export const modalBackdropColor = "#16112424";

export default function ModalBackdrop() {
  const themeType = useTheme((state) => state.themeType);
  return (
    <View
      style={[
        styles.backdrop,
        { backgroundColor: defaultAppearance[themeType].backdrop },
      ]}
      pointerEvents="none"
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
  },
});
