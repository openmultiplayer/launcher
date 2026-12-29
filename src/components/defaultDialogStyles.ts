import { StyleSheet } from "react-native";
import { defaultSize } from "../constants/defaultAppearance";

export const defaultDialogStyles = StyleSheet.create({
  panel: {
    borderRadius: defaultSize.panelRadius,
    maxWidth: "100%",
    shadowColor: "#080913",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.24,
    shadowRadius: 24,
  },
  close: {
    position: "absolute",
    top: 9,
    right: 9,
    width: 30,
    height: 30,
    borderRadius: defaultSize.radius,
    justifyContent: "center",
    alignItems: "center",
  },
  input: {
    fontFamily: "Proxima Nova Regular",
    fontSize: 14,
    paddingHorizontal: 10,
    height: 34,
    borderRadius: defaultSize.radius,
  },
  button: {
    minHeight: 34,
    borderRadius: defaultSize.radius,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: "center",
    justifyContent: "center",
  },
});
