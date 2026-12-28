import { StyleSheet, type TextStyle } from "react-native";

export const DEFAULT_ROW_HEIGHT = 34;

export const tableStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    paddingRight: 10,
  },
  status: {
    width: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    minWidth: 0,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingRight: 8,
  },
  ping: {
    width: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  mode: {
    width: "27%",
    minWidth: 94,
    maxWidth: 280,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 14,
  },
  players: {
    width: 72,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  number: {
    fontVariant: "tabular-nums" as unknown as TextStyle["fontVariant"],
    fontSize: 13,
  },
});
