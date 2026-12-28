import { shell } from "@tauri-apps/api";
import { t } from "i18next";
import { useCallback, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Icon from "../../components/Icon";
import HoverPressable from "../../components/HoverPressable";
import StaticModal from "../../components/StaticModal";
import { defaultDialogStyles } from "../../components/defaultDialogStyles";
import { defaultAppearance } from "../../constants/defaultAppearance";
import TabBar from "../../components/TabBar";
import Text from "../../components/Text";
import { images } from "../../constants/images";
import { useAppState } from "../../states/app";
import { useGenericPersistentState } from "../../states/genericStates";
import { useSettingsModal, type SettingsTab } from "../../states/settingsModal";
import { useTheme } from "../../states/theme";
import { useModalPresence } from "../../hooks/useModalPresence";
import Advanced from "./Tab/Advanced";
import General from "./Tab/General";
import Languages from "./Tab/Languages";
import Themes from "./Tab/Themes";
import Dialog from "../Legacy/Dialog";
import { LegacyButton } from "../Legacy/Controls";
import { LegacyView, legacyColor as color } from "../Legacy/styles";
import i18n from "../../locales";
import { handleTabListKeyDown } from "../../utils/tabKeyboard";

const SettingsModal = () => {
  const { nativeAppVersion, version } = useAppState();
  const { theme, isLegacy, themeType } = useTheme();
  const ui = defaultAppearance[themeType];
  const { hide, visible, tab: selectedTab, setTab } = useSettingsModal();
  const { mounted, closing } = useModalPresence(visible);
  const { language } = useGenericPersistentState();

  const tabs = useMemo<{ label: string; type: SettingsTab }[]>(
    () => [
      { label: t("settings_general_tab_title"), type: "general" },
      { label: t("settings_lang_tab_title"), type: "languages" },
      { label: t("settings_themes_tab_title"), type: "themes" },
      { label: t("settings_advanced_tab_title"), type: "advanced" },
    ],
    [t, i18n.language]
  );

  const tabComponents = useMemo(
    () => ({
      general: <General />,
      languages: <Languages />,
      themes: <Themes />,
      advanced: <Advanced />,
    }),
    []
  );

  const handleTabChange = useCallback(
    (type: SettingsTab) => {
      setTab(type);
    },
    [setTab]
  );

  const handleDismiss = useCallback(() => {
    hide();
  }, [hide]);

  const handleOpenMpPress = useCallback(() => {
    shell.open("https://open.mp/");
  }, []);

  const handleGithubPress = useCallback(() => {
    shell.open("https://github.com/openmultiplayer/launcher/");
  }, []);

  if (!mounted) {
    return null;
  }

  const footer = (
    <View
      style={[
        styles.appInfoContainer,
        !isLegacy && { borderTopWidth: 1, borderTopColor: ui.edge },
      ]}
    >
      <Text size={2} color={isLegacy ? theme.textPrimary : theme.textSecondary}>
        {t("settings_credits_made_by")}{" "}
        <Text
          size={2}
          onPress={handleOpenMpPress}
          color={isLegacy ? theme.primary : ui.accent}
        >
          open.mp
        </Text>{" "}
        |{" "}
        <Text
          size={2}
          onPress={handleGithubPress}
          color={isLegacy ? theme.primary : ui.accent}
        >
          {t("settings_credits_view_source_on_github")}
        </Text>{" "}
        | v{nativeAppVersion} (Build {version})
      </Text>
    </View>
  );

  if (isLegacy)
    return (
      <Dialog
        title={t("settings")}
        onClose={handleDismiss}
        wide
        closing={closing}
      >
        <LegacyView
          role="tablist"
          style={legacySettings.tabs}
          aria-label={t("settings")}
          onKeyDown={(event) =>
            handleTabListKeyDown(
              event,
              tabs.map(({ type }) => type),
              selectedTab,
              handleTabChange
            )
          }
        >
          {tabs.map(({ type, label }) => {
            const selected = selectedTab === type;
            return (
              <LegacyButton
                key={type}
                role="tab"
                aria-selected={selected}
                tabIndex={0}
                data-legacy-selected={selected}
                style={{
                  padding: "5px 8px",
                  minHeight: 0,
                  backgroundColor: selected ? color.accent : color.panel,
                  color: selected ? "white" : color.text,
                }}
                hoverStyle={{}}
                onClick={() => handleTabChange(type)}
              >
                {label}
              </LegacyButton>
            );
          })}
        </LegacyView>
        <View style={legacySettings.content}>{tabComponents[selectedTab]}</View>
        {footer}
      </Dialog>
    );

  return (
    <StaticModal
      onDismiss={handleDismiss}
      key={"settings-" + language}
      label={t("settings")}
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
          <Text semibold color={theme.textPrimary} style={styles.headingText}>
            {t("settings")}
          </Text>
        </View>
        <TabBar
          list={tabs}
          onChange={(type) => handleTabChange(type as SettingsTab)}
          selected={selectedTab}
          style={[styles.tabBar, { borderBottomColor: ui.edge }]}
        />
        {tabComponents[selectedTab]}
        {footer}
        <HoverPressable
          aria-label={t("close")}
          style={[
            defaultDialogStyles.close,
            { backgroundColor: ui.controlFill },
          ]}
          onPress={handleDismiss}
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
  container: { width: 520, maxHeight: "100%" },
  heading: { paddingHorizontal: 16, height: 40, justifyContent: "center" },
  headingText: { fontSize: 17 },
  tabBar: {
    minHeight: 40,
    paddingHorizontal: 16,
    paddingBottom: 6,
    borderBottomWidth: 1,
  },
  appInfoContainer: {
    minHeight: 30,
    justifyContent: "center",
    width: "100%",
    alignItems: "center",
  },
});

export default SettingsModal;

const legacySettings = StyleSheet.create({
  tabs: {
    flexDirection: "row",
    gap: 4,
    flexWrap: "wrap",
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: color.edge,
  },
  content: { minHeight: 228 },
});
