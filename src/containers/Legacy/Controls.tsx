import {
  forwardRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ComponentType,
  type ReactNode,
} from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageStyle,
  type TextProps,
  type TextInputProps,
  type TextStyle,
} from "react-native";
import { useTheme } from "../../states/theme";
import { legacyColor as color, legacyText, webStyle } from "./styles";

export const LegacyTextInput = TextInput as unknown as ComponentType<
  TextInputProps & { dataSet?: Record<string, string> }
>;

export function LegacyText({ style, ...props }: TextProps) {
  return <Text {...props} style={[legacyText, style]} />;
}

export function LegacyTooltip({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return title ? (
    <span title={title} style={{ display: "contents" }}>
      {children}
    </span>
  ) : (
    <>{children}</>
  );
}

export function LegacyIcon({
  src,
  size = 14,
  command,
  disabled,
}: {
  src: string;
  size?: number;
  command?: boolean;
  disabled?: boolean;
}) {
  const dark = useTheme((state) => state.themeType === "dark");
  const pixelated = src.includes("icons/legacy/") && !src.endsWith(".svg");
  const iconSize = command && pixelated ? 16 : size;
  const filter = disabled
    ? "grayscale(1)"
    : command && (src.endsWith(".svg") || (dark && src.endsWith("info.png")))
      ? dark
        ? "brightness(0) invert(89%) sepia(11%) saturate(720%) hue-rotate(203deg)"
        : "brightness(0) saturate(100%) invert(20%) sepia(15%) saturate(1500%) hue-rotate(216deg)"
      : undefined;
  return (
    <Image
      source={{ uri: src }}
      resizeMode="contain"
      style={
        {
          width: iconSize,
          height: iconSize,
          filter,
          imageRendering: pixelated ? "pixelated" : undefined,
        } as ImageStyle
      }
    />
  );
}

const actionStyle = {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  minHeight: 25,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: color.edge,
  borderRadius: 3,
  backgroundColor: color.panel,
} as const;

// Native buttons retain form submission, browser tooltips and menu focus targets.
export const LegacyButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & {
    primary?: boolean;
    hoverStyle?: CSSProperties;
  }
>(function LegacyButton(
  { style, primary, hoverStyle, disabled, type = "button", ...props },
  ref
) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      {...props}
      ref={ref}
      type={type}
      disabled={disabled}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        ...legacyText,
        display: "inline-flex",
        ...actionStyle,
        padding: "3px 7px",
        ...(primary && {
          backgroundColor: color.accent,
          borderColor: color.accentStrong,
          color: "white",
        }),
        whiteSpace: "nowrap",
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.46 : undefined,
        ...style,
        ...(hovered &&
          !disabled &&
          (hoverStyle ?? {
            backgroundColor: primary ? color.accentStrong : color.hover,
          })),
      }}
    />
  );
});

export function LegacyAction({
  label,
  onPress,
  primary,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
        actionStyle,
        {
          paddingVertical: 3,
          paddingHorizontal: 7,
          borderColor: primary ? color.accentStrong : color.edge,
          backgroundColor: primary
            ? hovered
              ? color.accentStrong
              : color.accent
            : hovered
              ? color.hover
              : color.panel,
        },
        webStyle({ cursor: "pointer", whiteSpace: "nowrap" }),
      ]}
    >
      <LegacyText style={primary && { color: "white" }}>{label}</LegacyText>
    </Pressable>
  );
}

export function LegacyLink({
  children,
  onPress,
  title,
}: {
  children: ReactNode;
  onPress: () => void;
  title?: string;
}) {
  return (
    <LegacyTooltip title={title}>
      <Pressable role="button" onPress={onPress} style={styles.link}>
        <LegacyText numberOfLines={1} style={styles.underline}>
          {children}
        </LegacyText>
      </Pressable>
    </LegacyTooltip>
  );
}

export function LegacyActions({ children }: { children: ReactNode }) {
  return <View style={styles.actions}>{children}</View>;
}

export function LegacyField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label style={fieldStyle}>
      <LegacyText>{label}</LegacyText>
      {children}
    </label>
  );
}

export function LegacyCheck({
  checked,
  onChange,
  children,
  style,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <label
      style={{ display: "inline-flex", gap: 4, alignItems: "center", ...style }}
    >
      <input
        type="checkbox"
        style={{ accentColor: color.accent, margin: 0, width: 13, height: 13 }}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <LegacyText>{children}</LegacyText>
    </label>
  );
}

export function LegacyNickname({
  id,
  value,
  onChange,
  onFocus,
  onBlur,
  suggestions,
  onSelect,
  inputStyle,
  placeholder,
  initialFocus,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  suggestions: string[];
  onSelect: (name: string) => void;
  inputStyle?: TextStyle;
  placeholder?: string;
  initialFocus?: boolean;
}) {
  return (
    <View>
      <LegacyTextInput
        nativeID={id}
        value={value}
        placeholder={placeholder}
        dataSet={initialFocus ? { initialFocus: "" } : undefined}
        onChangeText={onChange}
        onFocus={onFocus}
        onBlur={onBlur}
        style={[legacyInput, inputStyle]}
      />
      {suggestions.length > 0 && (
        <View style={styles.nicknamePopup}>
          {suggestions.map((name) => (
            <LegacyButton
              key={name}
              style={nicknameOption}
              onFocus={onFocus}
              onBlur={onBlur}
              onClick={() => onSelect(name)}
            >
              {name}
            </LegacyButton>
          ))}
        </View>
      )}
    </View>
  );
}

const fieldStyle = {
  display: "grid",
  gap: 5,
  marginBottom: 10,
} satisfies CSSProperties;

const nicknameOption = {
  display: "block",
  width: "100%",
  textAlign: "start",
  minHeight: 20,
  padding: "1px 6px",
  borderWidth: 0,
  backgroundColor: "transparent",
} satisfies CSSProperties;

export const legacyInput = {
  ...legacyText,
  minWidth: 0,
  minHeight: 24,
  backgroundColor: color.field,
  borderWidth: 1,
  borderColor: color.edge,
  borderRadius: 2,
  paddingVertical: 2,
  paddingHorizontal: 6,
};

const styles = StyleSheet.create({
  link: webStyle({
    cursor: "pointer",
    alignItems: "flex-start",
    minWidth: 0,
    maxWidth: "100%",
  }),
  underline: { textDecorationLine: "underline" },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 6,
    marginTop: 12,
  },
  nicknamePopup: {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    zIndex: 2,
    padding: 2,
    backgroundColor: color.field,
    borderWidth: 1,
    borderColor: color.edge,
  },
});
