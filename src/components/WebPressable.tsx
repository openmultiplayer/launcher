import type { ComponentType, RefAttributes } from "react";
import { Pressable, type PressableProps, type View } from "react-native";

export type WebPressableProps = PressableProps & { tabIndex?: number };

const WebPressable = Pressable as unknown as ComponentType<
  WebPressableProps & RefAttributes<View>
>;

export default WebPressable;
