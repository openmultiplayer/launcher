import { StyleSheet } from "react-native";
import { defaultSize } from "../constants/defaultAppearance";
import { webStyle } from "../containers/Legacy/styles";

export const defaultDialogStyles = StyleSheet.create({
  panel: webStyle({
    borderRadius: defaultSize.panelRadius,
    maxWidth: "100%",
    boxShadow: "0 8px 24px #0809133d",
  }),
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
