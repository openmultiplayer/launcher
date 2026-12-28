import { fs } from "@tauri-apps/api";
import { t } from "i18next";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Image,
  StyleSheet,
  TextInput,
  View,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Dialog from "../Legacy/Dialog";
import {
  LegacyAction,
  LegacyActions,
  LegacyButton,
  LegacyField,
  LegacyIcon,
  LegacyText,
  LegacyTextInput,
  legacyInput,
} from "../Legacy/Controls";
import { legacyColor as color, legacyInputStyle } from "../Legacy/styles";
import { useModalPresence } from "../../hooks/useModalPresence";
import { Details } from "../Legacy/Inspector";
import DropdownList from "../../components/DropdownList";
import FeatureDisabledOverlay from "../../components/FeatureDisabledOverlay";
import HoverPressable, { tintHover } from "../../components/HoverPressable";
import Icon from "../../components/Icon";
import NicknameAutocomplete from "../../components/NicknameAutocomplete";
import StaticModal from "../../components/StaticModal";
import { defaultDialogStyles } from "../../components/defaultDialogStyles";
import {
  defaultAppearance,
  defaultSize,
} from "../../constants/defaultAppearance";
import Text from "../../components/Text";
import { IN_GAME } from "../../constants/app";
import { images } from "../../constants/images";
import { useJoinServerPrompt } from "../../states/joinServerPrompt";
import { usePersistentServers, useServers } from "../../states/servers";
import { useSettings } from "../../states/settings";
import { useTheme } from "../../states/theme";
import { startGame } from "../../utils/game";
import {
  getSampVersionFromName,
  getSampVersionName,
  getSampVersions,
} from "../../utils/helpers";
import { SAMPDLLVersions } from "../../utils/types";

const JoinServerPrompt = () => {
  const { visible, server, showPrompt } = useJoinServerPrompt();
  const { mounted, closing } = useModalPresence(visible);
  const {
    getServerSettings,
    setServerSettings,
    updateInFavoritesList,
    updateInRecentlyJoinedList,
    perServerSettings,
  } = usePersistentServers();
  const { updateServer } = useServers();
  const { theme, themeType, isLegacy } = useTheme();
  const ui = defaultAppearance[themeType];
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [detectedVersion, setDetectedVersion] = useState<{
    key: string;
    version: SAMPDLLVersions;
  }>();
  const versionRequest = useRef(0);
  const [perServerNickname, setPerServerNickname] = useState("");
  const { nickName, gtasaPath, recentNicknames, removeRecentNickname } =
    useSettings();

  const settings = useMemo(() => {
    if (server) {
      return getServerSettings(server);
    }
    return undefined;
  }, [server, perServerSettings]);

  const versionKey = server ? `${server.ip}:${server.port}:${gtasaPath}` : "";
  const selectedVersion =
    settings?.sampVersion ??
    (detectedVersion?.key === versionKey ? detectedVersion.version : undefined);

  useEffect(() => {
    if (!visible) return;
    const request = ++versionRequest.current;
    setDetectedVersion(undefined);
    if (!server || settings?.sampVersion) return;

    const detectVersion = async () => {
      const version = await getInitialSampVersion();
      if (versionRequest.current === request) {
        setDetectedVersion({ key: versionKey, version });
      }
    };
    detectVersion();

    return () => {
      versionRequest.current++;
    };
  }, [
    visible,
    versionKey,
    server?.version,
    server?.rules?.artwork,
    server?.rules?.allowed_clients,
    settings?.sampVersion,
  ]);

  useEffect(() => {
    if (settings) {
      setPerServerNickname(settings.nickname || "");
    } else {
      setPerServerNickname("");
    }
  }, [visible, server?.ip, server?.port]);

  useEffect(() => {
    if (!visible) return;
    setPassword(server?.password ?? "");
  }, [visible, server?.ip, server?.port, server?.password]);

  useEffect(() => {
    setPasswordVisible(false);
  }, [visible, server?.ip, server?.port]);

  const passwordToggleLabel = t(
    passwordVisible ? "hide_password" : "show_password"
  );

  const bannerUrl = useMemo(() => {
    if (server && server.omp) {
      if (themeType === "dark") {
        if (server.omp.bannerDark && server.omp.bannerDark.length)
          return server.omp.bannerDark;
      } else {
        if (server.omp.bannerLight && server.omp.bannerLight.length)
          return server.omp.bannerLight;
      }
    }
    return "";
  }, [server, themeType]);

  const logoUrl = useMemo(() => {
    if (server && server.omp) {
      if (server.omp.logo && server.omp.logo.length) return server.omp.logo;
    }
    return "";
  }, [server]);

  const inputColors = {
    color: theme.textPrimary,
    backgroundColor: ui.inputFill,
  };

  const getInitialSampVersion = async (): Promise<SAMPDLLVersions> => {
    try {
      if (await fs.exists(`${gtasaPath}/samp.dll`)) return "custom";
    } catch (error) {
      console.error("Could not check for samp.dll:", error);
    }

    if (server?.version.includes("0.3.7")) {
      return "037R5_samp.dll";
    } else if (server?.rules["artwork"] === "Yes") {
      return "03DL_samp.dll";
    } else if (server?.rules["allowed_clients"]?.includes("0.3.DL")) {
      return "03DL_samp.dll";
    } else {
      return "037R5_samp.dll";
    }
  };

  const handleNicknameChange = useCallback(
    (text: string) => {
      setPerServerNickname(text);

      if (server) {
        if (settings) {
          setServerSettings(server, text, settings.sampVersion);
        } else {
          setServerSettings(server, text, undefined);
        }
      }
    },
    [server, settings, setServerSettings]
  );

  const handleConnect = useCallback(() => {
    if (server && selectedVersion) {
      if (server.hasPassword && password.length) {
        const srvCpy = { ...server };
        srvCpy.password = password;

        updateServer(srvCpy);
        updateInFavoritesList(srvCpy);
        updateInRecentlyJoinedList(srvCpy);
      }

      startGame(
        server,
        perServerNickname.length ? perServerNickname : nickName,
        gtasaPath,
        server.hasPassword ? password : "",
        selectedVersion
      );
      showPrompt(false);
    }
  }, [
    server,
    password,
    perServerNickname,
    nickName,
    gtasaPath,
    selectedVersion,
    updateServer,
    updateInFavoritesList,
    updateInRecentlyJoinedList,
    showPrompt,
  ]);

  const handleVersionChange = useCallback(
    async (value: string) => {
      const version = getSampVersionFromName(value);
      if (server) {
        if (settings) {
          setServerSettings(server, perServerNickname, version);
        } else {
          setServerSettings(server, perServerNickname || undefined, version);
        }
        versionRequest.current++;
        setDetectedVersion({ key: versionKey, version });
      }
    },
    [server, settings, perServerNickname, setServerSettings, versionKey]
  );

  if (!mounted) {
    return null;
  }

  if (isLegacy && server) {
    const previewBanner =
      bannerUrl ||
      (themeType === "dark" ? server.omp?.bannerLight : server.omp?.bannerDark);
    return (
      <Dialog
        title={t("legacy_properties")}
        onClose={() => showPrompt(false)}
        closing={closing}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            handleConnect();
          }}
        >
          <View style={legacyProperties.card}>
            <View style={legacyProperties.heading}>
              {logoUrl && <LegacyIcon src={logoUrl} size={18} />}
              <LegacyText
                role="heading"
                aria-level={3}
                style={legacyProperties.hostname}
              >
                {server.hostname}
              </LegacyText>
            </View>
            {previewBanner && (
              <img
                style={legacyPropertiesBanner}
                src={previewBanner}
                alt=""
                onError={(event) => {
                  event.currentTarget.hidden = true;
                }}
              />
            )}
            <Details server={server} showWebsite />
          </View>
          {server.hasPassword && (
            <LegacyField label={t("server_join_prompt_enter_password")}>
              <View style={styles.passwordField}>
                <LegacyTextInput
                  dataSet={{ initialFocus: "" }}
                  aria-label={t("server_join_prompt_enter_password")}
                  secureTextEntry={!passwordVisible}
                  style={[legacyInput, legacyProperties.passwordInput]}
                  value={password}
                  onChangeText={setPassword}
                />
                <LegacyButton
                  type="button"
                  title={passwordToggleLabel}
                  aria-label={passwordToggleLabel}
                  aria-pressed={passwordVisible}
                  style={legacyPasswordToggle}
                  onClick={() => setPasswordVisible((visible) => !visible)}
                >
                  <Icon
                    svg
                    image={
                      passwordVisible ? images.icons.eye : images.icons.eyeOff
                    }
                    size={14}
                    color={theme.textSecondary}
                  />
                </LegacyButton>
              </View>
            </LegacyField>
          )}
          <View style={legacyProperties.nickname}>
            <label htmlFor="legacy-server-nickname">{t("nickname")}</label>
            <NicknameAutocomplete
              id="legacy-server-nickname"
              initialFocus={!server.hasPassword}
              value={perServerNickname}
              placeholder={nickName}
              onChange={handleNicknameChange}
              suggestions={recentNicknames}
              onRemove={removeRecentNickname}
              ariaLabel={t("nickname")}
            />
          </View>
          <LegacyField label={t("samp_version")}>
            <select
              style={legacyInputStyle}
              value={selectedVersion ?? ""}
              onChange={(event) =>
                handleVersionChange(
                  getSampVersionName(event.target.value as SAMPDLLVersions)
                )
              }
            >
              {!selectedVersion && (
                <option value="" disabled>
                  …
                </option>
              )}
              {getSampVersions().map((version) => (
                <option key={version} value={version}>
                  {getSampVersionName(version)}
                </option>
              ))}
            </select>
          </LegacyField>
          <LegacyActions>
            <LegacyAction
              label={t("cancel")}
              onPress={() => showPrompt(false)}
            />
            <LegacyAction
              label={t("legacy_save")}
              onPress={() => showPrompt(false)}
            />
            <LegacyButton type="submit" primary disabled={!selectedVersion}>
              {t("connect")}
            </LegacyButton>
          </LegacyActions>
        </form>
      </Dialog>
    );
  }

  return (
    <StaticModal
      label={t("legacy_properties")}
      onDismiss={() => showPrompt(false)}
      closing={closing}
    >
      <View
        style={[
          defaultDialogStyles.panel,
          styles.container,
          { backgroundColor: ui.dialogSurface },
        ]}
      >
        {!!bannerUrl && (
          <View
            style={[
              styles.banner,
              { backgroundColor: theme.itemBackgroundColor },
            ]}
          >
            <Image
              source={{ uri: bannerUrl }}
              style={styles.bannerImage}
              resizeMode="cover"
            />
          </View>
        )}
        <View style={styles.content}>
          <View style={[styles.identity, !bannerUrl && styles.identityInset]}>
            {!!logoUrl && (
              <Image
                source={{ uri: logoUrl }}
                style={[
                  styles.logo,
                  {
                    backgroundColor: theme.itemBackgroundColor,
                    borderColor: ui.dialogSurface,
                  },
                ]}
                resizeMode="cover"
              />
            )}
            <View style={styles.serverName}>
              <Text
                semibold
                color={theme.textPrimary}
                numberOfLines={2}
                style={styles.hostname}
              >
                {server?.hostname}
              </Text>
              <Text color={theme.textSecondary} style={styles.address}>
                {server?.ip}:{server?.port}
              </Text>
            </View>
            <Icon
              svg
              image={
                server?.hasPassword ? images.icons.locked : images.icons.play
              }
              size={17}
              color={server?.hasPassword ? ui.warning : ui.accent}
            />
          </View>
          <Text color={theme.textSecondary} size={2}>
            {t("players")}: {server?.playerCount}/{server?.maxPlayers}
          </Text>

          {server?.hasPassword && (
            <View style={styles.field}>
              <Text
                semibold
                color={theme.textPrimary}
                size={2}
                numberOfLines={2}
              >
                {t("server_join_prompt_enter_password")}
              </Text>
              <View style={styles.passwordField}>
                <TextInput
                  {...{ dataSet: { initialFocus: "" } }}
                  aria-label={t("server_join_prompt_enter_password")}
                  placeholderTextColor={theme.textPlaceholder}
                  placeholder={t(
                    "server_join_prompt_enter_password_input_placeholder"
                  )}
                  secureTextEntry={!passwordVisible}
                  value={password}
                  onChangeText={setPassword}
                  style={[
                    defaultDialogStyles.input,
                    inputColors,
                    styles.passwordInput,
                  ]}
                />
                <HoverPressable
                  role="button"
                  aria-label={passwordToggleLabel}
                  aria-pressed={passwordVisible}
                  onPress={() => setPasswordVisible((visible) => !visible)}
                  style={styles.passwordToggle}
                >
                  <Icon
                    svg
                    image={
                      passwordVisible ? images.icons.eye : images.icons.eyeOff
                    }
                    size={16}
                    color={theme.textSecondary}
                  />
                </HoverPressable>
              </View>
            </View>
          )}

          <View style={styles.field}>
            <Text semibold color={theme.textPrimary} size={2}>
              {t("nickname")}
            </Text>
            <NicknameAutocomplete
              value={perServerNickname}
              onChange={handleNicknameChange}
              suggestions={recentNicknames}
              onRemove={removeRecentNickname}
              placeholder={nickName}
              ariaLabel={t("nickname")}
              initialFocus={!server?.hasPassword}
              style={{
                fontStyle: !perServerNickname.length ? "italic" : undefined,
              }}
            />
          </View>

          <HoverPressable
            style={[
              defaultDialogStyles.button,
              styles.connectAction,
              {
                backgroundColor: theme.primary,
                opacity: selectedVersion ? 1 : 0.6,
              },
            ]}
            hoverStyle={tintHover}
            onPress={handleConnect}
            disabled={!selectedVersion}
          >
            <Text semibold color="#FFFFFF" size={2}>
              {t("connect")}
            </Text>
          </HoverPressable>

          <View style={[styles.field, styles.versionSection]}>
            <Text semibold color={theme.textPrimary} size={2}>
              {t("samp_version")}
            </Text>
            <DropdownList
              ariaLabel={t("samp_version")}
              style={[
                styles.versionDropdown,
                { backgroundColor: ui.inputFill },
              ]}
              value={selectedVersion && getSampVersionName(selectedVersion)}
              items={getSampVersions().map((version) =>
                getSampVersionName(version)
              )}
              onChange={handleVersionChange}
            />
            {IN_GAME && <FeatureDisabledOverlay style={styles.overlay} />}
          </View>
        </View>

        <HoverPressable
          aria-label={t("close")}
          style={[
            defaultDialogStyles.close,
            { backgroundColor: ui.controlFill },
          ]}
          onPress={() => showPrompt(false)}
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
  container: { width: 376 },
  passwordField: { position: "relative", width: "100%" },
  passwordInput: { paddingRight: 34 },
  passwordToggle: {
    position: "absolute",
    top: 3,
    right: 3,
    width: 28,
    height: 28,
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  banner: {
    height: 82,
    overflow: "hidden",
    borderTopLeftRadius: defaultSize.panelRadius - 1,
    borderTopRightRadius: defaultSize.panelRadius - 1,
  },
  bannerImage: { width: "100%", height: "100%" },
  content: { padding: 16, gap: 9 },
  identity: { flexDirection: "row", alignItems: "center", gap: 9 },
  identityInset: { paddingRight: 30 },
  logo: { width: 44, height: 44, borderRadius: 22, borderWidth: 2 },
  serverName: { flex: 1, minWidth: 0, gap: 2 },
  hostname: { fontSize: 17 },
  address: {
    fontVariant: "tabular-nums" as unknown as TextStyle["fontVariant"],
    fontSize: 13,
  },
  field: { gap: 5 },
  connectAction: { order: 1 } as ViewStyle,
  versionSection: { zIndex: 90 },
  versionDropdown: { height: 34, width: "100%" },
  overlay: { zIndex: 101 },
});

export default JoinServerPrompt;

const legacyPropertiesBanner = {
  width: "100%",
  maxHeight: 64,
  objectFit: "cover",
  marginBottom: 7,
  borderRadius: 2,
} as const;

const legacyPasswordToggle = {
  position: "absolute",
  top: 1,
  right: 1,
  width: 22,
  height: 22,
  minHeight: 0,
  padding: 0,
  borderWidth: 0,
  borderRadius: 3,
  backgroundColor: "transparent",
} satisfies CSSProperties;

const legacyProperties = StyleSheet.create({
  card: {
    marginBottom: 9,
    padding: 8,
    borderWidth: 1,
    borderColor: color.edge,
    borderRadius: 3,
    backgroundColor: color.panel,
  },
  passwordInput: { paddingRight: 26 },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  hostname: { flexShrink: 1, fontSize: 14, fontWeight: "bold" },
  nickname: { gap: 5, marginBottom: 10, zIndex: 2 },
});
