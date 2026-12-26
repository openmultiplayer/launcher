import { shell } from "@tauri-apps/api";
import { appWindow } from "@tauri-apps/api/window";
import { ReactNode, useMemo, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { useTranslation } from "react-i18next";
import { images } from "../../constants/images";
import { useRecentNicknames } from "../../hooks/useRecentNicknames";
import { useAddThirdPartyServerModal } from "../../states/addThirdPartyServerModal";
import { useAppState } from "../../states/app";
import {
  useGenericPersistentState,
  useGenericTempState,
} from "../../states/genericStates";
import { useJoinServerPrompt } from "../../states/joinServerPrompt";
import { usePersistentServers } from "../../states/servers";
import { useSettings } from "../../states/settings";
import { useSettingsModal } from "../../states/settingsModal";
import { useTheme } from "../../states/theme";
import {
  exportFavoriteListFile,
  importFavoriteListFile,
} from "../../utils/game";
import { fetchServers, languageFilters } from "../../utils/helpers";
import { queryServer } from "../../utils/query";
import { copyServerInfo } from "../../utils/serverInfo";
import { getServerEndpoint, ListType } from "../../utils/types";
import { Browser } from "../MainBody/useBrowser";
import Dialog from "./Dialog";
import {
  LegacyAction,
  LegacyActions,
  LegacyButton,
  LegacyCheck,
  LegacyField,
  LegacyIcon,
  LegacyLink,
  LegacyNickname,
  LegacyText,
  LegacyTextInput,
  legacyInput,
} from "./Controls";
import { legacyColor as color, webStyle } from "./styles";
import { Inspector, SideLists } from "./Inspector";
import MenuBar, { Command, CommandIcon } from "./MenuBar";
import { legacyIcons } from "./icons";
import Splitter from "./Splitter";

const icons = images.icons;
const tabs: { value: ListType; label: string }[] = [
  { value: "favorites", label: "favorites" },
  { value: "internet", label: "internet" },
  { value: "partners", label: "partners" },
  { value: "recentlyjoined", label: "recently_joined" },
];

export default function LegacyBrowser({
  browser,
  children,
}: {
  browser: Browser;
  children: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const { width: windowWidth } = useWindowDimensions();
  const { selected, rows, hasFilters } = browser;
  const { listType, setListType, searchData, setSearchData, clearFilters } =
    useGenericTempState();
  const { legacySideLists: sideLists, showLegacySideLists: showSideLists } =
    useGenericPersistentState();
  const { nickName, recentNicknames, setNickName } = useSettings();
  const { dropdownOpen, openDropdown, closeDropdown, selectNickname } =
    useRecentNicknames(setNickName);
  const {
    favorites,
    removeFromFavorites,
    addToFavorites,
    clearRecentlyJoined,
  } = usePersistentServers();
  const { showPrompt, setServer } = useJoinServerPrompt();
  const { nativeAppVersion, version } = useAppState();
  const { themeType, setTheme } = useTheme();
  const [dialog, setDialog] = useState<"search" | "about" | null>(null);
  const [inspector, setInspector] = useState(true);
  const [status, setStatus] = useState(true);
  const [width, setWidth] = useState(0.3);
  const [height, setHeight] = useState(0.55);
  const isFavorite =
    selected &&
    favorites.some(
      (row) => getServerEndpoint(row) === getServerEndpoint(selected)
    );
  const summary = useMemo(() => {
    const seen = new Set<string>();
    let players = 0;
    let slots = 0;
    for (const row of rows) {
      const endpoint = getServerEndpoint(row);
      if (seen.has(endpoint)) continue;
      seen.add(endpoint);
      if (Number.isFinite(row.playerCount) && row.playerCount > 0)
        players += row.playerCount;
      if (Number.isFinite(row.maxPlayers) && row.maxPlayers > 0)
        slots += row.maxPlayers;
    }
    const format = new Intl.NumberFormat(i18n.resolvedLanguage ?? "en");
    return {
      count: seen.size,
      servers: format.format(seen.size),
      players: format.format(players),
      slots: format.format(slots),
    };
  }, [rows, i18n.resolvedLanguage]);

  function openSelected() {
    if (!selected) return;
    setServer(selected);
    showPrompt(true);
  }

  function refreshSelected() {
    if (selected) queryServer(selected, listType);
  }

  const connect: Command = {
    label: t("connect"),
    icon: legacyIcons.connect,
    run: openSelected,
    disabled: !selected,
  };
  const add: Command = {
    label: t("legacy_add_server"),
    icon: legacyIcons.add,
    run: () =>
      useAddThirdPartyServerModal.getState().showAddThirdPartyServer(true),
  };
  const remove: Command = {
    label: t("remove_from_favorites"),
    icon: legacyIcons.remove,
    disabled: !isFavorite,
    run: () => {
      if (selected && isFavorite) removeFromFavorites(selected);
    },
  };
  const refresh: Command = {
    label: t("legacy_refresh_server"),
    icon: legacyIcons.refresh,
    run: refreshSelected,
    disabled: !selected,
  };
  const master: Command = {
    label: t("legacy_master_refresh"),
    icon: legacyIcons.masterUpdate,
    run: () => void fetchServers(),
    separator: true,
  };
  const copy: Command = {
    label: t("copy_server_info"),
    icon: legacyIcons.copy,
    disabled: !selected,
    separator: true,
    run: () => {
      if (selected) copyServerInfo(selected);
    },
  };
  const properties: Command = {
    label: t("legacy_properties"),
    icon: legacyIcons.properties,
    run: openSelected,
    disabled: !selected,
  };
  const settings: Command = {
    label: t("settings"),
    icon: legacyIcons.settings,
    separator: true,
    run: () => useSettingsModal.getState().show(),
  };
  const help: Command = {
    label: t("legacy_help_topics"),
    icon: legacyIcons.help,
    separator: true,
    run: () => shell.open("https://open.mp/docs"),
  };
  const about: Command = {
    label: t("legacy_about"),
    icon: legacyIcons.about,
    run: () => setDialog("about"),
  };
  const find: Command = {
    label: t("legacy_find"),
    icon: icons.search,
    run: () => setDialog("search"),
  };

  const serverCommands = [
    connect,
    { ...add, separator: true },
    remove,
    refresh,
    master,
    copy,
    properties,
  ];
  if (selected && !isFavorite)
    serverCommands.push({
      label: t("add_to_favorites"),
      icon: icons.favAdd,
      separator: true,
      run: () => addToFavorites(selected),
    });
  if (listType === "recentlyjoined")
    serverCommands.push({
      label: t("legacy_clear_history"),
      icon: icons.clean,
      separator: true,
      run: clearRecentlyJoined,
    });

  const menus = [
    {
      label: t("legacy_file"),
      commands: [
        {
          label: t("settings_import_favorite_list_file"),
          icon: legacyIcons.import,
          run: importFavoriteListFile,
        },
        {
          label: t("settings_export_favorite_list_file"),
          icon: legacyIcons.export,
          run: () => void exportFavoriteListFile(),
        },
        {
          label: t("legacy_exit"),
          icon: legacyIcons.exit,
          run: () => appWindow.close(),
          separator: true,
        },
      ],
    },
    {
      label: t("legacy_view"),
      commands: [
        {
          label: t("legacy_inspector"),
          checked: inspector,
          run: () => setInspector(!inspector),
        },
        {
          label: t("legacy_status_bar"),
          checked: status,
          run: () => setStatus(!status),
        },
        {
          label: t("legacy_side_lists"),
          checked: sideLists,
          run: () => showSideLists(!sideLists),
        },
        { ...find, separator: true },
        {
          label: t("legacy_dark_mode"),
          checked: themeType === "dark",
          run: () => setTheme(themeType === "dark" ? "light" : "dark"),
        },
        {
          label: t("legacy_reset_layout"),
          run: () => {
            setWidth(0.3);
            setHeight(0.55);
            setInspector(true);
            setStatus(true);
            showSideLists(true);
          },
        },
      ],
    },
    { label: t("legacy_servers"), commands: serverCommands },
    { label: t("legacy_tools"), commands: [settings] },
    {
      label: t("legacy_help"),
      commands: [
        help,
        {
          label: "open.mp",
          icon: legacyIcons.website,
          run: () => shell.open("https://open.mp/"),
        },
        about,
      ],
    },
  ];

  const suggestions = dropdownOpen ? recentNicknames : [];

  return (
    <View role="main" style={styles.browser}>
      <View style={[styles.bar, styles.navigation]}>
        <MenuBar menus={menus} />
      </View>
      <View
        style={[
          styles.bar,
          styles.toolbar,
          suggestions.length > 0 && styles.toolbarOpen,
        ]}
        accessibilityRole="toolbar"
        accessibilityLabel={t("legacy_server_actions")}
      >
        {[
          connect,
          add,
          remove,
          refresh,
          master,
          copy,
          properties,
          settings,
          help,
          about,
        ].map((command) => {
          const divider = command.separator || command === add;
          return (
            <LegacyButton
              key={command.label}
              disabled={command.disabled}
              title={command.label}
              aria-label={command.label}
              style={{
                ...toolbarButton,
                ...(divider && { marginInlineStart: 6 }),
              }}
              hoverStyle={toolbarHover}
              onClick={command.run}
            >
              {divider && (
                <View pointerEvents="none" style={styles.toolbarDivider} />
              )}
              <CommandIcon command={command} />
            </LegacyButton>
          );
        })}
        <View style={styles.nickname}>
          <label htmlFor="legacy-nickname" style={{ color: color.quiet }}>
            {t("nickname")}
          </label>
          <LegacyNickname
            id="legacy-nickname"
            value={nickName}
            onChange={setNickName}
            onFocus={openDropdown}
            onBlur={closeDropdown}
            suggestions={suggestions}
            onSelect={selectNickname}
            inputStyle={{
              width: Math.min(158, Math.max(70, windowWidth * 0.16)),
              height: 22,
              minHeight: 0,
            }}
          />
        </View>
        {hasFilters && (
          <LegacyButton
            style={toolbarButton}
            hoverStyle={toolbarHover}
            onClick={clearFilters}
          >
            {t("clear_server_filters")}
          </LegacyButton>
        )}
        <LegacyButton
          style={{
            ...toolbarButton,
            marginInlineStart: "auto",
            paddingInline: 5,
          }}
          hoverStyle={toolbarHover}
          onClick={() => shell.open("https://open.mp/")}
        >
          <LegacyIcon src={icons.omp} command />
          open.mp
        </LegacyButton>
      </View>
      <View nativeID="legacy-workspace" style={styles.workspace}>
        {children}
        {sideLists && (
          <>
            <Splitter
              axis="x"
              name={t("legacy_resize_side")}
              value={width}
              min={0.2}
              max={0.45}
              initial={0.3}
              onChange={setWidth}
            />
            <View
              nativeID="legacy-sidebar"
              role="complementary"
              style={[
                styles.sidebar,
                {
                  flexBasis: `${width * 100}%`,
                  minWidth: windowWidth <= 640 ? 120 : 145,
                },
              ]}
            >
              <SideLists
                server={selected}
                ratio={height}
                setRatio={setHeight}
              />
            </View>
          </>
        )}
      </View>
      {inspector && <Inspector server={selected} />}
      <View
        role="navigation"
        accessibilityLabel={t("legacy_servers")}
        style={styles.tabs}
      >
        {tabs.map(({ value, label }) => {
          const selected = listType === value;
          return (
            <LegacyButton
              key={value}
              aria-pressed={selected}
              data-legacy-selected={selected}
              style={{
                ...tabStyle,
                ...(selected && { backgroundColor: color.panel }),
              }}
              onClick={() => setListType(value)}
            >
              {t(label)}
            </LegacyButton>
          );
        })}
      </View>
      {status && (
        <View style={styles.status}>
          <LegacyText role="status" style={styles.statusText}>
            {t("legacy_totals", summary)}
          </LegacyText>
        </View>
      )}
      {dialog && (
        <Dialog
          title={t(dialog === "search" ? "legacy_find" : "legacy_about")}
          onClose={() => setDialog(null)}
        >
          {dialog === "search" ? (
            <>
              <LegacyField label={t("search_for_server_hostname_mode")}>
                <LegacyTextInput
                  dataSet={{ initialFocus: "" }}
                  value={searchData.query}
                  onChangeText={(text) => setSearchData("query", text)}
                  onSubmitEditing={() => setDialog(null)}
                  style={legacyInput}
                />
              </LegacyField>
              <LegacyCheck
                checked={searchData.ompOnly}
                onChange={(value) => setSearchData("ompOnly", value)}
              >
                {t("filter_only_omp_servers")}
              </LegacyCheck>
              <details style={{ marginTop: 8 }}>
                <summary style={{ cursor: "pointer", marginBottom: 4 }}>
                  {t("settings_lang_tab_title")}
                </summary>
                {languageFilters.map(({ name }) => (
                  <LegacyCheck
                    key={name}
                    style={{ margin: "3px 8px 3px 0" }}
                    checked={searchData.languages.includes(name)}
                    onChange={(checked) =>
                      setSearchData(
                        "languages",
                        checked
                          ? [...searchData.languages, name]
                          : searchData.languages.filter(
                              (language) => language !== name
                            )
                      )
                    }
                  >
                    {name}
                  </LegacyCheck>
                ))}
              </details>
              <LegacyActions>
                <LegacyAction
                  label={t("clear_server_filters")}
                  onPress={clearFilters}
                />
                <LegacyAction
                  label={t("close")}
                  primary
                  onPress={() => setDialog(null)}
                />
              </LegacyActions>
            </>
          ) : (
            <View style={styles.about}>
              <LegacyIcon src={icons.omp} size={38} />
              <LegacyText style={styles.bold}>Open Multiplayer</LegacyText>
              <LegacyText>
                v{nativeAppVersion} ({t("legacy_build")} {version})
              </LegacyText>
              <LegacyLink onPress={() => shell.open("https://open.mp/")}>
                open.mp
              </LegacyLink>
              <LegacyLink
                onPress={() =>
                  shell.open("https://github.com/openmultiplayer/launcher/")
                }
              >
                {t("settings_credits_view_source_on_github")}
              </LegacyLink>
            </View>
          )}
        </Dialog>
      )}
    </View>
  );
}

const toolbarButton = {
  position: "relative",
  minWidth: 22,
  height: 23,
  minHeight: 0,
  padding: 2,
  gap: 5,
  borderColor: "transparent",
  borderRadius: 2,
  backgroundColor: "transparent",
} as const;

const toolbarHover = { borderColor: color.edge, backgroundColor: color.hover };

const tabStyle = {
  minHeight: 21,
  padding: "1px 9px",
  borderTopWidth: 0,
  borderRadius: "0 0 3px 3px",
  backgroundColor: color.tab,
  boxShadow: "inset 0 1px #ffffff50",
};

const styles = StyleSheet.create({
  browser: { flex: 1, minHeight: 0 },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 1,
    paddingHorizontal: 5,
    gap: 3,
    borderBottomWidth: 1,
    borderBottomColor: color.edge,
    minHeight: 23,
  },
  navigation: {
    justifyContent: "space-between",
    backgroundColor: color.panel,
    zIndex: 4,
    minHeight: 27,
  },
  toolbar: webStyle({ minHeight: 32, overflowX: "auto" }),
  toolbarOpen: { overflow: "visible", zIndex: 4 },
  toolbarDivider: {
    position: "absolute",
    top: 0,
    bottom: 0,
    start: -5,
    width: 1,
    backgroundColor: color.edge,
  },
  nickname: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderStartWidth: 1,
    borderStartColor: color.edge,
    paddingStart: 6,
  },
  workspace: { flex: 1, flexDirection: "row", minHeight: 0 },
  sidebar: { flexShrink: 0, maxWidth: "45%" },
  tabs: {
    flexDirection: "row",
    gap: 2,
    paddingHorizontal: 5,
    paddingBottom: 2,
    borderTopWidth: 1,
    borderTopColor: color.edge,
    ...webStyle({ overflowX: "auto" }),
  },
  status: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    paddingVertical: 4,
    paddingHorizontal: 9,
    backgroundColor: color.panel,
    borderTopWidth: 1,
    borderTopColor: color.edge,
  },
  statusText: { color: color.quiet },
  about: { alignItems: "center", gap: 6 },
  bold: { fontWeight: "bold" },
});
