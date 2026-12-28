import { memo, useMemo } from "react";
import { ColorValue, Image, ImageStyle, StyleProp } from "react-native";
import { convertRgbToFilter } from "../utils/filter";
import HoverPressable from "./HoverPressable";

interface IconProps {
  image: string;
  title?: string;
  size: number;
  color?: ColorValue;
  onPress?: () => void;
  style?: StyleProp<ImageStyle>;
  svg?: boolean;
}

const Icon = memo<IconProps>(
  ({ image, title, size, color, onPress, style, svg = false }) => {
    const iconStyle = useMemo(
      () => ({
        height: size,
        width: size,
      }),
      [size]
    );

    const iconComponent = useMemo(() => {
      if (svg) {
        return (
          <img
            src={image}
            height={size}
            width={size}
            alt={title || ""}
            style={{
              ...(style as any),
              filter: color
                ? convertRgbToFilter(color as string).filter
                : undefined,
            }}
          />
        );
      }

      return (
        <Image
          source={{ uri: image }}
          tintColor={color}
          resizeMode="stretch"
          style={[iconStyle, style]}
        />
      );
    }, [svg, image, size, title, color, style]);

    const wrappedIcon = useMemo(() => {
      if (title) {
        return (
          <div title={title} style={iconStyle}>
            {iconComponent}
          </div>
        );
      }
      return iconComponent;
    }, [title, iconStyle, iconComponent]);

    if (onPress) {
      return (
        <HoverPressable onPress={onPress} style={iconStyle}>
          {wrappedIcon}
        </HoverPressable>
      );
    }

    return wrappedIcon;
  }
);

Icon.displayName = "Icon";

export default Icon;
