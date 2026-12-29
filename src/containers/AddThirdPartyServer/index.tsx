import { clipboard } from "@tauri-apps/api";
import { t } from "i18next";
import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, TextInput, TouchableOpacity, View } from "react-native";
import Icon from "../../components/Icon";
import StaticModal from "../../components/StaticModal";
import { defaultDialogStyles } from "../../components/defaultDialogStyles";
import { defaultAppearance } from "../../constants/defaultAppearance";
import Text from "../../components/Text";
import { images } from "../../constants/images";
import { useAddThirdPartyServerModal } from "../../states/addThirdPartyServerModal";
import { usePersistentServers } from "../../states/servers";
import Dialog from "../Legacy/Dialog";
import {
  LegacyAction,
  LegacyActions,
  LegacyButton,
  LegacyField,
  LegacyTextInput,
  legacyInput,
} from "../Legacy/Controls";
import { useTheme } from "../../states/theme";
import { Log } from "../../utils/logger";
import { Server } from "../../utils/types";
import {
  isValidDomain,
  validateServerAddressIPv4,
} from "../../utils/validation";

const AddThirdPartyServerModal = () => {
  const { visible, showAddThirdPartyServer } = useAddThirdPartyServerModal();
  const { theme, isLegacy, themeType } = useTheme();
  const ui = defaultAppearance[themeType];
  const editVersion = useRef(0);
  const [serverAddress, setServerAddress] = useState("");
  const { addToFavorites } = usePersistentServers();

  useEffect(() => {
    if (!visible) return;
    let active = true;
    const requestVersion = editVersion.current;
    clipboard
      .readText()
      .then((text) => {
        if (active && text && editVersion.current === requestVersion) {
          setServerAddress(text);
        }
      })
      .catch((error) =>
        Log.debug("Unable to read server address from clipboard", error)
      );
    return () => {
      active = false;
    };
  }, [visible]);

  function handleAddressChange(value: string) {
    editVersion.current++;
    setServerAddress(value);
  }

  const addServer = useCallback(() => {
    const serverInfo: Server = {
      ip: "",
      port: 0,
      hostname: "No information",
      playerCount: 0,
      maxPlayers: 0,
      gameMode: "-",
      language: "-",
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
      showAddThirdPartyServer(false);
    }
  }, [serverAddress, addToFavorites, showAddThirdPartyServer]);

  if (!visible) {
    return null;
  }

  if (isLegacy)
    return (
      <Dialog
        title={t("legacy_add_server")}
        onClose={() => showAddThirdPartyServer(false)}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            addServer();
          }}
        >
          <LegacyField label={t("legacy_server_address")}>
            <LegacyTextInput
              dataSet={{ initialFocus: "" }}
              style={legacyInput}
              value={serverAddress}
              placeholder="127.0.0.1:7777"
              onChangeText={handleAddressChange}
            />
          </LegacyField>
          <LegacyActions>
            <LegacyAction
              label={t("cancel")}
              onPress={() => showAddThirdPartyServer(false)}
            />
            <LegacyButton type="submit" primary>
              {t("add")}
            </LegacyButton>
          </LegacyActions>
        </form>
      </Dialog>
    );

  return (
    <StaticModal
      label={t("legacy_add_server")}
      onDismiss={() => showAddThirdPartyServer(false)}
    >
      <View
        style={[
          defaultDialogStyles.panel,
          styles.container,
          { backgroundColor: ui.dialogSurface },
        ]}
      >
        <View style={styles.heading}>
          <Text semibold color={theme.textPrimary} style={styles.title}>
            {t("legacy_add_server")}
          </Text>
        </View>
        <Text color={theme.textSecondary} size={2} numberOfLines={2}>
          {t("add_server_modal_description_1")}
        </Text>
        <View style={styles.field}>
          <Text semibold color={theme.textPrimary} size={2}>
            {t("address")}
          </Text>
          <TextInput
            placeholder="IP:Port"
            placeholderTextColor={theme.textPlaceholder}
            value={serverAddress}
            onSubmitEditing={addServer}
            onChangeText={handleAddressChange}
            style={[
              defaultDialogStyles.input,
              {
                color: theme.textPrimary,
                backgroundColor: ui.inputFill,
              },
            ]}
          />
          <Text color={theme.textSecondary} size={2}>
            {t("add_server_modal_description_2")}
          </Text>
        </View>
        <TouchableOpacity
          style={[
            defaultDialogStyles.button,
            { backgroundColor: theme.primary },
          ]}
          onPress={addServer}
        >
          <Text semibold color="#FFFFFF" size={2}>
            {t("add")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityLabel={t("close")}
          style={[
            defaultDialogStyles.close,
            { backgroundColor: ui.controlFill },
          ]}
          onPress={() => showAddThirdPartyServer(false)}
        >
          <Icon
            svg
            image={images.icons.close}
            size={16}
            color={theme.textPrimary}
          />
        </TouchableOpacity>
      </View>
    </StaticModal>
  );
};

const styles = StyleSheet.create({
  container: { width: 350, padding: 16, gap: 12 },
  heading: { paddingRight: 30 },
  title: { fontSize: 17 },
  field: { gap: 5 },
});

export default AddThirdPartyServerModal;
