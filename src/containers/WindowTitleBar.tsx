import { LegacyButton, LegacyIcon, LegacyText } from "./Legacy/Controls";
import { LegacyView, legacyColor as color, webStyle } from "./Legacy/styles";
import { invoke } from "@tauri-apps/api";
import { appWindow } from "@tauri-apps/api/window";
import { useTranslation } from "react-i18next";
import { memo, useCallback, useMemo } from "react";
import { ColorValue, StyleSheet, View } from "react-native";
import Icon from "../components/Icon";
import HoverPressable from "../components/HoverPressable";
import Text from "../components/Text";
import { IN_GAME, IN_GAME_PROCESS_ID } from "../constants/app";
import { images } from "../constants/images";
import { defaultSize } from "../constants/defaultAppearance";
import { useSettingsModal } from "../states/settingsModal";
import { useTheme } from "../states/theme";
import { sc } from "../utils/sizeScaler";

interface NativeButtonProps {
  size?: number;
  iconSize?: number;
  image: string;
  title?: string;
  onPress: () => void;
}

const NativeWindowTitleBarButtons = memo<NativeButtonProps>(
  ({ size = sc(30), image, onPress, iconSize = 15, title = "" }) => {
    const { theme } = useTheme();

    const buttonStyle = useMemo(
      () => ({
        height: size,
        width: size,
        borderRadius: sc(3),
      }),
      [size]
    );

    const pressableStyle = useMemo(
      () =>
        ({
          height: "100%",
          width: "100%",
          justifyContent: "center" as const,
          alignItems: "center" as const,
          borderRadius: sc(3),
        }) as const,
      []
    );

    return (
      <div className="titlebar-button" style={buttonStyle}>
        <HoverPressable style={pressableStyle} onPress={onPress}>
          <Icon
            title={title}
            image={image}
            size={iconSize}
            color={theme.textPrimary}
          />
        </HoverPressable>
      </div>
    );
  }
);

interface CustomButtonProps {
  size?: number;
  iconSize?: number;
  image: string;
  title?: string;
  onPress: () => void;
  marginRight?: number;
  className?: string;
  color?: ColorValue;
  backgroundColor?: string;
}

const CustomWindowTitleBarButtons = memo<CustomButtonProps>(
  ({
    size = defaultSize.control,
    image,
    onPress,
    iconSize = sc(20),
    title = "",
    className,
    marginRight = 0,
    color,
    backgroundColor,
  }) => {
    const isSvg = useMemo(() => image.includes(".svg"), [image]);

    const containerStyle = useMemo(
      () => ({
        height: size,
        width: size,
        borderRadius: defaultSize.radius,
        marginRight,
        backgroundColor,
      }),
      [size, marginRight, backgroundColor]
    );

    const pressableStyle = useMemo(
      () =>
        ({
          height: "100%",
          width: "100%",
          justifyContent: "center" as const,
          alignItems: "center" as const,
          borderRadius: defaultSize.radius,
        }) as const,
      []
    );

    return (
      <div className={className} style={containerStyle}>
        <HoverPressable style={pressableStyle} onPress={onPress}>
          <Icon
            svg={isSvg}
            title={title}
            image={image}
            size={iconSize}
            color={color}
          />
        </HoverPressable>
      </div>
    );
  }
);

const WindowTitleBar = memo(() => {
  const { t, i18n } = useTranslation();
  const { theme, themePreference, cycleTheme, isLegacy } = useTheme();
  const { show: showSettings } = useSettingsModal();

  const containerStyles = useMemo(
    () => ({
      main: {
        width: "100%",
        display: "flex",
        flexDirection: "row" as const,
        justifyContent: "space-between" as const,
        alignItems: "center" as const,
        userSelect: "none" as const,
        paddingTop: 9,
        paddingHorizontal: defaultSize.gutter,
        paddingBottom: 8,
      },
      leftSection: {
        flexDirection: "row" as const,
        alignItems: "center" as const,
        flex: 1,
      },
      logoContainer: [
        styles.logoContainer,
        { backgroundColor: theme.itemBackgroundColor },
      ],
      titleText: {
        marginLeft: 9,
        fontSize: 15,
      },
      dragRegion: {
        position: "absolute" as const,
        top: 0,
        left: 0,
        height: 49,
        width: "100%",
        display: "flex",
        flexDirection: "row" as const,
        justifyContent: "space-between" as const,
        alignItems: "center" as const,
        padding: sc(15),
      },
      rightSection: {
        flexDirection: "row" as const,
        alignItems: "center" as const,
        height: "100%",
      },
      inputs: {
        height: "100%",
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-end",
        marginRight: sc(10),
      },
      reconnectButton: {
        height: sc(35),
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: sc(20),
        borderRadius: sc(5),
        backgroundColor: theme.primary,
        // @ts-ignore
        filter: `drop-shadow(0 0 20px ${theme.primary}44)`,
      },
      reconnectHover: webStyle({
        filter: `drop-shadow(0 0 20px ${theme.primary}44) brightness(1.08)`,
      }),
    }),
    [theme.itemBackgroundColor, theme.primary]
  );

  const handleReconnect = useCallback(() => {
    invoke("send_message_to_game", {
      id: IN_GAME_PROCESS_ID,
      message: "reconnect",
    });
  }, []);

  const handleThemeToggle = useCallback(() => {
    cycleTheme();
  }, [cycleTheme]);

  const handleMinimize = useCallback(() => {
    appWindow.minimize();
  }, []);

  const handleMaximize = useCallback(() => {
    appWindow.toggleMaximize();
  }, []);

  const handleClose = useCallback(() => {
    if (IN_GAME) {
      invoke("send_message_to_game", {
        id: IN_GAME_PROCESS_ID,
        message: "close_overlay",
      });
    }

    setTimeout(
      () => {
        appWindow.close();
      },
      IN_GAME ? 300 : 0
    );
  }, []);

  const themeIcon = useMemo(
    () =>
      themePreference === "light"
        ? images.icons.lightTheme
        : themePreference === "dark"
          ? images.icons.darkTheme
          : images.icons.systemTheme,
    [themePreference]
  );

  const buttonTitles = useMemo(() => {
    return {
      reconnect: t("reconnect"),
      settings: t("settings"),
      minimize: t("minimize"),
      maximize: t("maximize"),
      close: t("close"),
    };
  }, [t, i18n.language]);

  if (isLegacy) {
    return (
      <LegacyView
        role="banner"
        dataSet={{ tauriDragRegion: "" }}
        style={legacyCaption.bar}
      >
        <View style={{ pointerEvents: "none" }}>
          <LegacyIcon src={images.icons.omp} size={18} />
        </View>
        <LegacyText style={legacyCaption.title}>Open Multiplayer</LegacyText>
        {[
          { label: buttonTitles.minimize, glyph: "−", run: handleMinimize },
          { label: buttonTitles.maximize, glyph: "□", run: handleMaximize },
          { label: buttonTitles.close, glyph: "×", run: handleClose },
        ].map(({ label, glyph, run }) => (
          <LegacyButton
            key={glyph}
            title={label}
            aria-label={label}
            style={captionButton}
            hoverStyle={
              glyph === "×"
                ? { backgroundColor: "#a12e48", color: "#fff" }
                : undefined
            }
            onClick={run}
          >
            {glyph}
          </LegacyButton>
        ))}
      </LegacyView>
    );
  }

  return (
    // @ts-ignore
    <View style={containerStyles.main}>
      <View style={containerStyles.leftSection}>
        <View style={containerStyles.logoContainer}>
          <Icon image={images.icons.omp} size={sc(22)} />
        </View>
        <Text
          semibold
          size={3}
          color={theme.textPrimary}
          style={containerStyles.titleText}
        >
          Open Multiplayer
        </Text>
      </View>
      {!IN_GAME && (
        <div data-tauri-drag-region style={containerStyles.dragRegion} />
      )}
      {/* @ts-ignore */}
      <View style={containerStyles.rightSection}>
        {IN_GAME && (
          // @ts-ignore
          <View style={containerStyles.inputs}>
            <HoverPressable
              onPress={handleReconnect}
              hoverStyle={containerStyles.reconnectHover}
              // @ts-ignore
              style={containerStyles.reconnectButton}
            >
              <Text style={{ fontSize: sc(18) }} color="white" semibold>
                {buttonTitles.reconnect}
              </Text>
            </HoverPressable>
          </View>
        )}
        <CustomWindowTitleBarButtons
          title={t(`theme_${themePreference}`)}
          iconSize={21}
          image={themeIcon}
          color={theme.textSecondary}
          backgroundColor={theme.itemBackgroundColor}
          marginRight={6}
          onPress={handleThemeToggle}
        />
        {!IN_GAME && (
          <>
            <CustomWindowTitleBarButtons
              title={buttonTitles.settings}
              image={images.icons.settings}
              marginRight={12}
              color={theme.textSecondary}
              backgroundColor={theme.itemBackgroundColor}
              onPress={() => showSettings()}
            />
            <NativeWindowTitleBarButtons
              title={buttonTitles.minimize}
              image={images.icons.windowMinimize}
              onPress={handleMinimize}
            />
            <NativeWindowTitleBarButtons
              title={buttonTitles.maximize}
              image={images.icons.windowMaximize}
              onPress={handleMaximize}
            />
          </>
        )}
        <NativeWindowTitleBarButtons
          title={buttonTitles.close}
          image={images.icons.windowClose}
          onPress={handleClose}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  logoContainer: {
    height: sc(32),
    width: sc(32),
    alignItems: "center",
    justifyContent: "center",
    borderRadius: sc(5),
  },
});

NativeWindowTitleBarButtons.displayName = "NativeWindowTitleBarButtons";
CustomWindowTitleBarButtons.displayName = "CustomWindowTitleBarButtons";
WindowTitleBar.displayName = "WindowTitleBar";

export default WindowTitleBar;

const captionButton = {
  flex: "0 0 29px",
  height: "100%",
  border: 0,
  backgroundColor: "transparent",
  fontSize: 11,
  marginInlineStart: -8,
};

const legacyCaption = StyleSheet.create({
  bar: webStyle({
    height: 30,
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 30,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingInlineStart: 10,
    backgroundColor: color.caption,
    borderBottomWidth: 1,
    borderBottomColor: color.edge,
    userSelect: "none",
  }),
  title: webStyle({
    fontSize: 12,
    fontWeight: 650,
    pointerEvents: "none",
    flex: 1,
  }),
});
