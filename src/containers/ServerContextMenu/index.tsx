import { LegacyMenuItem, LegacyMenuPopup } from "../Legacy/MenuBar";
import { LegacyView, webStyle } from "../Legacy/styles";
import { t } from "i18next";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import Icon from "../../components/Icon";
import Text from "../../components/Text";
import { images } from "../../constants/images";
import { useContextMenu } from "../../states/contextMenu";
import { useJoinServerPrompt } from "../../states/joinServerPrompt";
import { usePersistentServers } from "../../states/servers";
import { useSettings } from "../../states/settings";
import { legacyIcons } from "../Legacy/icons";
import { copyServerInfo } from "../../utils/serverInfo";
import { useTheme } from "../../states/theme";
import { startGame } from "../../utils/game";
import { sc } from "../../utils/sizeScaler";

const ContextMenu = memo(() => {
  const { width, height } = useWindowDimensions();
  const { theme, isLegacy } = useTheme();
  const { visible, position, server, hide } = useContextMenu();
  const { showPrompt, setServer } = useJoinServerPrompt();
  const { addToFavorites, removeFromFavorites, favorites } =
    usePersistentServers();
  const { nickName, gtasaPath } = useSettings();

  const [connectBtnBgCol, setConnectBtnBgCol] = useState(theme.secondary);
  const [favBtnBgCol, setFavBtnBgCol] = useState(theme.secondary);
  const [cpyBtnBgCol, setCpyBtnBgCol] = useState(theme.secondary);

  useEffect(() => {
    setConnectBtnBgCol(theme.secondary);
    setFavBtnBgCol(theme.secondary);
    setCpyBtnBgCol(theme.secondary);
  }, [theme.secondary]);

  const favorited = useMemo(() => {
    if (!server) return false;
    return favorites.some(
      (fav) => fav.ip === server.ip && fav.port === server.port
    );
  }, [server, favorites]);

  const menuStyles = useMemo(
    () => ({
      overlay: {
        position: "absolute" as const,
        height: height,
        width: width,
        left: 0,
        zIndex: 60,
      },
      backdrop: {
        height: "100%",
        width: "100%",
        cursor: "default",
      },
      menu: {
        position: "absolute" as const,
        top: position.y - sc(60),
        left: position.x,
        borderRadius: 4,
        backgroundColor: theme.secondary,
        shadowColor: "#000",
        shadowOffset: {
          width: 0,
          height: 3,
        },
        shadowOpacity: 0.8,
        shadowRadius: 4.65,
        justifyContent: "center" as const,
        overflow: "hidden" as const,
      },
    }),
    [height, width, position, theme, sc]
  );

  const getButtonStyle = (bgColor: string, paddingLeft: number) => ({
    backgroundColor: bgColor,
    paddingLeft,
    paddingRight: 30,
    paddingVertical: 7,
    flexDirection: "row" as const,
    alignItems: "center" as const,
  });

  const hideMenu = useCallback(() => {
    setFavBtnBgCol(theme.secondary);
    setCpyBtnBgCol(theme.secondary);
    hide();
  }, [theme.secondary, hide]);

  const handleConnect = useCallback(() => {
    if (server) {
      if (server.hasPassword) {
        setServer(server);
        showPrompt(true);
      } else {
        startGame(server, nickName, gtasaPath, "");
      }
      hide();
    }
  }, [server, nickName, gtasaPath, hide, setServer, showPrompt]);

  const handleFavoriteToggle = useCallback(() => {
    if (!server) return;

    if (favorited) {
      removeFromFavorites(server);
    } else {
      addToFavorites(server);
    }
    hideMenu();
  }, [server, favorited, removeFromFavorites, addToFavorites, hideMenu]);

  const handleCopyInfo = useCallback(() => {
    if (!server) return;

    copyServerInfo(server);
    hideMenu();
  }, [server, hideMenu]);

  if (!visible) {
    return null;
  }

  if (isLegacy)
    return (
      <LegacyView
        style={legacyContextShade}
        onPointerDown={(event) => {
          if (event.target === event.currentTarget) hide();
        }}
      >
        <LegacyMenuPopup
          label={t("legacy_servers")}
          style={{
            left: Math.max(4, Math.min(position.x, width - 255)),
            top: Math.max(4, Math.min(position.y, height - 122)),
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              hide();
              document.querySelector<HTMLElement>("#legacy-grid")?.focus();
            }
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            const buttons = Array.from(
              event.currentTarget.querySelectorAll("button")
            );
            const current = buttons.indexOf(event.target as HTMLButtonElement);
            buttons[
              (current +
                buttons.length +
                (event.key === "ArrowDown" ? 1 : -1)) %
                buttons.length
            ]?.focus();
            event.preventDefault();
          }}
        >
          <LegacyMenuItem
            ref={(node) => node?.focus()}
            command={{
              label: t("connect"),
              icon: legacyIcons.connect,
              run: handleConnect,
            }}
          />
          <LegacyMenuItem
            command={{
              label: t(
                favorited ? "remove_from_favorites" : "add_to_favorites"
              ),
              icon: favorited ? legacyIcons.remove : legacyIcons.add,
              run: handleFavoriteToggle,
            }}
          />
          <LegacyMenuItem
            command={{
              label: t("copy_server_info"),
              icon: legacyIcons.copy,
              run: handleCopyInfo,
            }}
          />
          <LegacyMenuItem
            command={{
              label: t("legacy_properties"),
              icon: legacyIcons.properties,
              run: () => {
                setServer(server);
                showPrompt(true);
                hide();
              },
            }}
          />
        </LegacyMenuPopup>
      </LegacyView>
    );

  return (
    <View style={menuStyles.overlay}>
      <Pressable
        // @ts-ignore
        style={menuStyles.backdrop}
        onPress={hide}
      />
      <View style={menuStyles.menu}>
        <Pressable
          onHoverIn={() => setConnectBtnBgCol(theme.primary)}
          onHoverOut={() => setConnectBtnBgCol(theme.secondary)}
          onPress={handleConnect}
          style={getButtonStyle(connectBtnBgCol, 8)}
        >
          <Icon
            style={{ marginRight: 3 }}
            image={images.icons.play}
            color={
              connectBtnBgCol === theme.primary ? "#FFFFFF" : theme.primary
            }
            size={sc(23)}
          />
          <Text
            semibold
            size={1}
            color={
              connectBtnBgCol === theme.primary ? "#FFFFFF" : theme.textPrimary
            }
          >
            {t("connect")}
          </Text>
        </Pressable>
        <Pressable
          onHoverIn={() => setFavBtnBgCol(theme.primary)}
          onHoverOut={() => setFavBtnBgCol(theme.secondary)}
          onPress={handleFavoriteToggle}
          style={getButtonStyle(favBtnBgCol, 10)}
        >
          <Icon
            style={{ marginRight: 5 }}
            image={favorited ? images.icons.unfavorite : images.icons.favorite}
            size={sc(17)}
          />
          <Text
            semibold
            size={1}
            color={favBtnBgCol === theme.primary ? "#FFFFFF" : theme.textPrimary}
          >
            {favorited ? t("remove_from_favorites") : t("add_to_favorites")}
          </Text>
        </Pressable>
        <Pressable
          onHoverIn={() => setCpyBtnBgCol(theme.primary)}
          onHoverOut={() => setCpyBtnBgCol(theme.secondary)}
          onPress={handleCopyInfo}
          style={getButtonStyle(cpyBtnBgCol, 10)}
        >
          <Icon
            style={{ marginRight: 5 }}
            image={images.icons.copy}
            size={sc(17)}
          />
          <Text
            semibold
            size={1}
            color={cpyBtnBgCol === theme.primary ? "#FFFFFF" : theme.textPrimary}
          >
            {t("copy_server_info")}
          </Text>
        </Pressable>
      </View>
    </View>
  );
});

ContextMenu.displayName = "ContextMenu";

export default ContextMenu;

const legacyContextShade = webStyle({
  position: "fixed",
  inset: 0,
  zIndex: 60,
});
