import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { defaultAppearance } from "../constants/defaultAppearance";
import { webStyle } from "../containers/Legacy/styles";
import { useTheme } from "../states/theme";
import WebPressable, { type WebPressableProps } from "./WebPressable";

export const tintHover = webStyle({ filter: "brightness(1.08)" });

interface HoverPressableProps extends Omit<WebPressableProps, "style"> {
  style?: StyleProp<ViewStyle>;
  hoverStyle?: StyleProp<ViewStyle>;
  pressedStyle?: StyleProp<ViewStyle>;
}

export default function HoverPressable({
  style,
  hoverStyle,
  pressedStyle,
  disabled,
  role = "button",
  ...props
}: HoverPressableProps) {
  const { themeType, isLegacy } = useTheme();
  const ui = defaultAppearance[themeType];
  const hover =
    hoverStyle ?? (!isLegacy ? { backgroundColor: ui.hover } : undefined);

  return (
    <WebPressable
      role={role}
      {...props}
      disabled={disabled}
      style={({
        hovered,
        pressed,
      }: {
        hovered?: boolean;
        pressed: boolean;
      }) => [
        style,
        !disabled && hovered && hover,
        !disabled && pressed && (pressedStyle ?? styles.pressed),
        webStyle({ cursor: disabled ? "default" : "pointer" }),
      ]}
    />
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.8 },
});
