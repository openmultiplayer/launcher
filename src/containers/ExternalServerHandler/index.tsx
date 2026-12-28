import { invoke } from "@tauri-apps/api";
import { listen } from "@tauri-apps/api/event";
import { t } from "i18next";
import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import Icon from "../../components/Icon";
import HoverPressable, { tintHover } from "../../components/HoverPressable";
import StaticModal from "../../components/StaticModal";
import { defaultDialogStyles } from "../../components/defaultDialogStyles";
import { defaultAppearance } from "../../constants/defaultAppearance";
import Dialog from "../Legacy/Dialog";
import { LegacyAction, LegacyActions, LegacyText } from "../Legacy/Controls";
import Text from "../../components/Text";
import { images } from "../../constants/images";
import { usePersistentServers } from "../../states/servers";
import { useSettings } from "../../states/settings";
import { useTheme } from "../../states/theme";
import { startGame } from "../../utils/game";
import { Log } from "../../utils/logger";
import { useModalPresence } from "../../hooks/useModalPresence";
import { sc } from "../../utils/sizeScaler";
import { Server } from "../../utils/types";
import {
  isValidDomain,
  validateServerAddressIPv4,
} from "../../utils/validation";

const ExternalServerHandler = () => {
  const [visible, showModal] = useState(false);
  const { mounted, closing } = useModalPresence(visible);
  const { nickName, gtasaPath } = useSettings();
  const { theme, isLegacy, themeType } = useTheme();
  const ui = defaultAppearance[themeType];
  const [serverAddress, setServerAddress] = useState("");
  const { addToFavorites } = usePersistentServers();

  useEffect(() => {
    try {
      (async () => {
        const value = await invoke<string>("get_uri_scheme_value");
        if (
          value.length &&
          (value.includes("omp://") || value.includes("samp://"))
        ) {
          const serverAddress = value
            .replace("omp://", "")
            .replace("samp://", "")
            .replace("/", "");

          showModal(true);
          setServerAddress(serverAddress);
        }
      })();
    } catch (e) {
      Log.error(e);
    }

    const unlisten = listen<string>("scheme-request-received", (event) => {
      if (typeof event.payload === "string") {
        if (
          event.payload.includes("omp://") ||
          event.payload.includes("samp://")
        ) {
          const serverAddress = event.payload
            .replace("omp://", "")
            .replace("samp://", "")
            .replace("/", "");

          showModal(true);
          setServerAddress(serverAddress);
        }
      }
    });

    return () => {
      unlisten.then((f) => f());
    };
  }, []);

  const addServer = useCallback(() => {
    const serverInfo: Server = {
      ip: "",
      port: 0,
      hostname: "No information",
      playerCount: 0,
      maxPlayers: 0,
      gameMode: "",
      language: "",
      hasPassword: false,
      version: "-",
      usingOmp: false,
      partner: false,
      ping: 0,
      players: [],
      password: "",
      rules: {} as Server["rules"],
    };

    if (serverAddress.length) {
      if (serverAddress.includes(":")) {
        const data = serverAddress.split(":");
        serverInfo.ip = data[0];
        serverInfo.port = parseInt(data[1]);
        serverInfo.hostname += ` (${serverInfo.ip}:${serverInfo.port})`;
      } else {
        if (
          validateServerAddressIPv4(serverAddress) ||
          isValidDomain(serverAddress)
        ) {
          serverInfo.ip = serverAddress;
          serverInfo.port = 7777;
          serverInfo.hostname += ` (${serverInfo.ip}:${serverInfo.port})`;
        }
      }

      addToFavorites(serverInfo);
      showModal(false);
    }
  }, [serverAddress, addToFavorites]);

  const joinServer = useCallback(() => {
    const serverInfo: Server = {
      ip: "",
      port: 0,
      hostname: "No information",
      playerCount: 0,
      maxPlayers: 0,
      gameMode: "",
      language: "",
      hasPassword: false,
      version: "-",
      usingOmp: false,
      partner: false,
      ping: 0,
      players: [],
      password: "",
      rules: {} as Server["rules"],
    };

    if (serverAddress.length) {
      if (serverAddress.includes(":")) {
        const data = serverAddress.split(":");
        serverInfo.ip = data[0];
        serverInfo.port = parseInt(data[1]);
        serverInfo.hostname += ` (${serverInfo.ip}:${serverInfo.port})`;
      } else {
        if (
          validateServerAddressIPv4(serverAddress) ||
          isValidDomain(serverAddress)
        ) {
          serverInfo.ip = serverAddress;
          serverInfo.port = 7777;
          serverInfo.hostname += ` (${serverInfo.ip}:${serverInfo.port})`;
        }
      }

      startGame(serverInfo, nickName, gtasaPath, "");
      showModal(false);
    }
  }, [serverAddress, nickName, gtasaPath]);

  const dynamicStyles = useMemo(
    () => ({
      container: {
        backgroundColor: ui.dialogSurface,
      },
      serverAddressText: {
        backgroundColor: ui.inputFill,
      },
      button: {
        backgroundColor: theme.primary,
      },
    }),
    [theme.primary, ui.dialogSurface, ui.inputFill]
  );

  if (!mounted) {
    return null;
  }

  if (isLegacy)
    return (
      <Dialog
        title={t("add_or_play_external_server")}
        onClose={() => showModal(false)}
        closing={closing}
      >
        <LegacyText style={{ marginVertical: 11 }}>{serverAddress}</LegacyText>
        <LegacyActions>
          <LegacyAction label={t("cancel")} onPress={() => showModal(false)} />
          <LegacyAction label={t("add")} onPress={addServer} />
          <LegacyAction label={t("play")} primary onPress={joinServer} />
        </LegacyActions>
      </Dialog>
    );

  return (
    <StaticModal
      label={t("add_or_play_external_server")}
      onDismiss={() => showModal(false)}
      closing={closing}
    >
      <View
        style={[
          defaultDialogStyles.panel,
          styles.container,
          dynamicStyles.container,
        ]}
      >
        <View style={styles.titleContainer}>
          <Text color={theme.textPrimary} size={4} bold>
            {t("add_or_play_external_server")}
          </Text>
          <Text color={theme.textPrimary} size={2}></Text>
        </View>
        <Text
          size={3}
          color={theme.textPrimary}
          style={[styles.serverAddressText, dynamicStyles.serverAddressText]}
        >
          {serverAddress}
        </Text>
        <View style={styles.buttonsContainer}>
          <HoverPressable
            style={[styles.button, { backgroundColor: ui.controlFill }]}
            onPress={addServer}
          >
            <Text semibold color={theme.textPrimary} size={2}>
              {t("add")}
            </Text>
          </HoverPressable>
          <HoverPressable
            style={[styles.button, dynamicStyles.button]}
            hoverStyle={tintHover}
            onPress={joinServer}
          >
            <Text semibold color={"#FFFFFF"} size={2}>
              {t("play")}
            </Text>
          </HoverPressable>
        </View>

        <HoverPressable
          aria-label={t("close")}
          style={[
            defaultDialogStyles.close,
            { backgroundColor: ui.controlFill },
          ]}
          onPress={() => showModal(false)}
        >
          <Icon
            image={images.icons.close}
            size={sc(20)}
            color={theme.textSecondary}
          />
        </HoverPressable>
      </View>
    </StaticModal>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 340,
    alignItems: "center",
    overflow: "hidden",
    paddingVertical: sc(11),
  },
  titleContainer: {
    width: 300,
    marginTop: sc(2),
  },
  serverAddressText: {
    textAlign: "center",
    paddingVertical: sc(10),
    paddingHorizontal: sc(10),
    marginTop: sc(10),
    width: 300,
    borderRadius: sc(5),
  },
  buttonsContainer: {
    width: 300,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  button: {
    width: 147,
    height: sc(38),
    marginTop: sc(10),
    borderRadius: sc(5),
    justifyContent: "center",
    alignItems: "center",
  },
});

export default ExternalServerHandler;
