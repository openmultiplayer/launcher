import { invoke, shell } from "@tauri-apps/api";
import { open } from "@tauri-apps/api/dialog";
import { t } from "i18next";
import { StyleSheet, TextInput, View } from "react-native";
import HoverPressable from "../../../components/HoverPressable";
import Text from "../../../components/Text";
import { defaultDialogStyles } from "../../../components/defaultDialogStyles";
import { defaultAppearance } from "../../../constants/defaultAppearance";
import { useAppState } from "../../../states/app";
import { useMessageBox } from "../../../states/messageModal";
import { usePersistentServers } from "../../../states/servers";
import { useSettings } from "../../../states/settings";
import { useTheme } from "../../../states/theme";
import { checkDirectoryValidity } from "../../../utils/game";
import { Log } from "../../../utils/logger";
import { sc } from "../../../utils/sizeScaler";
import { stateStorage } from "../../../utils/stateStorage";
import { Server } from "../../../utils/types";

const General = () => {
  const { hostOS } = useAppState();
  const { theme, themeType, isLegacy } = useTheme();
  const ui = defaultAppearance[themeType];
  const buttonInk = isLegacy ? "#FFFFFF" : theme.textPrimary;
  const buttonSurface = {
    backgroundColor: isLegacy ? `${theme.primary}BB` : ui.controlFill,
  };
  const { gtasaPath, setGTASAPath, setNickName } = useSettings();
  const { updateInfo, version } = useAppState();
  const showMessageBox = useMessageBox((state) => state.showMessageBox);

  const selectPath = async () => {
    const selected: string = (await open({
      defaultPath:
        hostOS === "Windows_NT" ? gtasaPath.replace(/\//g, "\\") : gtasaPath,
      directory: true,
    })) as string;

    if (selected) {
      const newPath = selected.replace(/\\/g, "/");

      const isDirValid = await checkDirectoryValidity(newPath);
      if (isDirValid) setGTASAPath(newPath);
    }
  };

  const importDataFromSAMP = async () => {
    try {
      const path: string = await invoke("get_gtasa_path_from_samp");
      if (path.length) {
        const newPath = path.replace(/\\/g, "/");
        const isDirValid = await checkDirectoryValidity(newPath);
        if (isDirValid) setGTASAPath(newPath);
      }

      const name: string = await invoke("get_nickname_from_samp");
      if (name.length) {
        setNickName(name);
      }
    } catch (e) {
      Log.debug(e);
    }
  };

  const importFavListFromSAMP = async () => {
    await invoke("get_samp_favorite_list").then((a) => {
      const userData: {
        file_id: string;
        file_version: number;
        server_count: number;
        favorite_servers: {
          ip: string;
          port: number;
          name: string;
          password: string;
          rcon: string;
        }[];
      } = JSON.parse(a as string);

      if (userData.file_id === "SAMP") {
        const { addToFavorites } = usePersistentServers.getState();
        userData.favorite_servers.forEach((server) => {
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
            password: "",
            players: [],
            rules: {} as Server["rules"],
          };

          if (server.ip.length) {
            serverInfo.ip = server.ip;
            serverInfo.port = server.port;
            if (server.name.includes("(Retrieving info...)")) {
              serverInfo.hostname += ` (${serverInfo.ip}:${serverInfo.port})`;
            } else {
              serverInfo.hostname = server.name;
            }

            if (server.password.length) {
              serverInfo.password = server.password;
            }

            addToFavorites(serverInfo);
          }
        });
      }
    });
  };

  const importActions = [
    {
      key: "settings_import_nickname_gta_path_from_samp",
      run: importDataFromSAMP,
    },
    { key: "settings_import_samp_favorite_list", run: importFavListFromSAMP },
  ];

  return (
    <View style={isLegacy ? styles.legacyContent : styles.content}>
      <Text semibold color={theme.textPrimary} size={2}>
        {t("settings_gta_path_input_label")}:
      </Text>
      <View style={styles.pathInputContainer}>
        <TextInput
          value={gtasaPath}
          onChangeText={(text) => setGTASAPath(text)}
          style={[
            isLegacy
              ? styles.pathInput
              : [defaultDialogStyles.input, styles.defaultPathInput],
            {
              color: theme.textPrimary,
              backgroundColor: isLegacy
                ? theme.textInputBackgroundColor
                : ui.inputFill,
            },
          ]}
        />
        <HoverPressable
          style={[
            isLegacy
              ? styles.browseButton
              : [defaultDialogStyles.button, styles.defaultBrowseButton],
            buttonSurface,
          ]}
          onPress={() => selectPath()}
        >
          <Text semibold color={buttonInk} size={2}>
            {t("browse")}
          </Text>
        </HoverPressable>
      </View>
      <View
        style={
          isLegacy
            ? undefined
            : [styles.importActions, { backgroundColor: ui.controlFill }]
        }
      >
        {importActions.map(({ key, run }, index) => {
          const label = t(key);
          return (
            <HoverPressable
              key={key}
              style={[
                isLegacy
                  ? [styles.importButton, buttonSurface]
                  : styles.importRow,
                !isLegacy &&
                  index > 0 && { borderTopWidth: 1, borderTopColor: ui.edge },
              ]}
              aria-label={isLegacy ? undefined : label}
              onPress={run}
            >
              <Text
                semibold={isLegacy}
                color={buttonInk}
                size={2}
                numberOfLines={isLegacy ? 1 : 0}
                style={isLegacy ? undefined : styles.importLabel}
              >
                {label}
              </Text>
              {!isLegacy && (
                <Text
                  aria-hidden
                  color={ui.accent}
                  style={styles.importChevron}
                >
                  ›
                </Text>
              )}
            </HoverPressable>
          );
        })}
      </View>
      <HoverPressable
        style={[
          isLegacy
            ? [styles.resetButton, { backgroundColor: "red" }]
            : styles.defaultResetButton,
        ]}
        onPress={() =>
          showMessageBox({
            title: t("settings_reset_application_data_confirmation_title"),
            description: t(
              "settings_reset_application_data_confirmation_description"
            ),
            buttons: [
              {
                title: t("cancel"),
                onPress: () => {},
              },
              {
                title: t("reset"),
                onPress: () => {
                  stateStorage.clear();
                  localStorage.clear();
                  window.location.reload();
                },
              },
            ],
          })
        }
      >
        <Text
          semibold
          color={isLegacy ? buttonInk : ui.warning}
          size={2}
          numberOfLines={isLegacy ? 1 : 0}
        >
          {t("settings_reset_application_data")}
        </Text>
      </HoverPressable>
      <View style={isLegacy ? styles.appInfoContainer : undefined}>
        {updateInfo && updateInfo.version != version && (
          <Text
            style={{ marginBottom: sc(10) }}
            semibold
            size={2}
            onPress={() => shell.open(updateInfo?.download)}
            color={theme.primary}
          >
            {t("settings_new_update_available")}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16 },
  legacyContent: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    overflow: "hidden",
    flex: 1,
  },
  defaultPathInput: { flex: 1, minWidth: 0 },
  defaultBrowseButton: { marginLeft: 8 },
  importActions: { marginTop: 14, borderRadius: 6, overflow: "hidden" },
  importRow: {
    minHeight: 36,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  importLabel: { flex: 1, minWidth: 0 },
  importChevron: { fontSize: 20 },
  defaultResetButton: {
    alignSelf: "flex-end",
    maxWidth: "100%",
    marginTop: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  pathInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginTop: 7,
  },
  pathInput: {
    paddingHorizontal: sc(10),
    flex: 1,
    height: sc(38),
    borderRadius: sc(5),
    // @ts-ignore
    outlineStyle: "none",
    fontFamily: "Proxima Nova Regular",
    fontSize: sc(17),
  },
  browseButton: {
    height: sc(36),
    paddingHorizontal: sc(15),
    borderRadius: sc(5),
    marginLeft: sc(10),
    justifyContent: "center",
    alignItems: "center",
  },
  importButton: {
    marginTop: sc(8),
    height: sc(36),
    paddingHorizontal: sc(10),
    borderRadius: sc(5),
    justifyContent: "center",
    alignItems: "center",
  },
  resetButton: {
    marginTop: sc(8),
    height: sc(36),
    paddingHorizontal: sc(10),
    borderRadius: sc(5),
    justifyContent: "center",
    alignItems: "center",
  },
  appInfoContainer: {
    flex: 1,
    justifyContent: "flex-end",
    width: "100%",
    alignItems: "center",
  },
});

export default General;
