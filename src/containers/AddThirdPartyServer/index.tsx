import { clipboard } from "@tauri-apps/api";
import { t } from "i18next";
import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import Icon from "../../components/Icon";
import HoverPressable, { tintHover } from "../../components/HoverPressable";
import StaticModal from "../../components/StaticModal";
import { defaultDialogStyles } from "../../components/defaultDialogStyles";
import { defaultAppearance } from "../../constants/defaultAppearance";
import Text from "../../components/Text";
import { images } from "../../constants/images";
import { useAddThirdPartyServerModal } from "../../states/addThirdPartyServerModal";
import { usePersistentServers } from "../../states/servers";
import { useModalPresence } from "../../hooks/useModalPresence";
import Dialog from "../Legacy/Dialog";
import {
  LegacyAction,
  LegacyActions,
  LegacyButton,
  LegacyField,
  LegacyText,
  LegacyTextInput,
  legacyInput,
} from "../Legacy/Controls";
import { useTheme } from "../../states/theme";
import { Log } from "../../utils/logger";
import { Server } from "../../utils/types";
import { parseServerAddress } from "../../utils/validation";
import { legacyColor as color } from "../Legacy/styles";

const AddThirdPartyServerModal = () => {
  const { visible, showAddThirdPartyServer } = useAddThirdPartyServerModal();
  const { mounted, closing } = useModalPresence(visible);
  const { theme, isLegacy, themeType } = useTheme();
  const ui = defaultAppearance[themeType];
  const editVersion = useRef(0);
  const [serverAddress, setServerAddress] = useState("");
  const [addressError, setAddressError] = useState<
    "invalid" | "duplicate" | null
  >(null);
  const { favorites, addToFavorites } = usePersistentServers();

  useEffect(() => {
    if (!visible) return;
    let active = true;
    editVersion.current++;
    const requestVersion = editVersion.current;
    setServerAddress("");
    setAddressError(null);
    clipboard
      .readText()
      .then((text) => {
        if (
          !active ||
          editVersion.current !== requestVersion ||
          typeof text !== "string"
        )
          return;
        if (parseServerAddress(text)) {
          setServerAddress(text.trim());
          setAddressError(null);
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
    setAddressError(null);
  }

  const addServer = useCallback(() => {
    const parsedAddress = parseServerAddress(serverAddress);
    if (!parsedAddress) {
      setAddressError("invalid");
      return;
    }
    if (
      favorites.some(
        (server) =>
          server.port === parsedAddress.port &&
          server.ip.toLowerCase() === parsedAddress.ip.toLowerCase()
      )
    ) {
      setAddressError("duplicate");
      return;
    }

    const serverInfo: Server = {
      ip: parsedAddress.ip,
      port: parsedAddress.port,
      hostname: `No information (${parsedAddress.ip}:${parsedAddress.port})`,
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

    addToFavorites(serverInfo);
    showAddThirdPartyServer(false);
  }, [serverAddress, favorites, addToFavorites, showAddThirdPartyServer]);

  if (!mounted) {
    return null;
  }

  const hasAddressError = addressError !== null;
  const addressErrorMessage = t(
    addressError === "duplicate"
      ? "legacy_duplicate_address"
      : "legacy_invalid_address"
  );

  if (isLegacy)
    return (
      <Dialog
        title={t("legacy_add_server")}
        onClose={() => showAddThirdPartyServer(false)}
        closing={closing}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            addServer();
          }}
        >
          <LegacyField label={t("legacy_server_address")}>
            <LegacyTextInput
              aria-invalid={hasAddressError}
              dataSet={{ initialFocus: "" }}
              style={[
                legacyInput,
                hasAddressError && { borderColor: color.warning },
              ]}
              value={serverAddress}
              placeholder="127.0.0.1:7777"
              onChangeText={handleAddressChange}
            />
          </LegacyField>
          {hasAddressError && (
            <LegacyText
              role="alert"
              style={{ color: color.warning, marginTop: 6 }}
            >
              {addressErrorMessage}
            </LegacyText>
          )}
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
      closing={closing}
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
            aria-label={t("address")}
            aria-invalid={hasAddressError}
            aria-describedby={
              hasAddressError ? "add-server-address-error" : undefined
            }
            value={serverAddress}
            onSubmitEditing={addServer}
            onChangeText={handleAddressChange}
            style={[
              defaultDialogStyles.input,
              {
                color: theme.textPrimary,
                backgroundColor: ui.inputFill,
              },
              hasAddressError && {
                borderWidth: 1,
                borderColor: ui.warning,
              },
            ]}
          />
          {hasAddressError ? (
            <Text
              id="add-server-address-error"
              role="alert"
              color={ui.warning}
              size={2}
              numberOfLines={2}
            >
              {addressErrorMessage}
            </Text>
          ) : (
            <Text color={theme.textSecondary} size={2}>
              {t("add_server_modal_description_2")}
            </Text>
          )}
        </View>
        <HoverPressable
          style={[
            defaultDialogStyles.button,
            { backgroundColor: theme.primary },
          ]}
          hoverStyle={tintHover}
          onPress={addServer}
        >
          <Text semibold color="#FFFFFF" size={2}>
            {t("add")}
          </Text>
        </HoverPressable>
        <HoverPressable
          aria-label={t("close")}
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
        </HoverPressable>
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
