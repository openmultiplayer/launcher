import { shell } from "@tauri-apps/api";
import { appWindow } from "@tauri-apps/api/window";
import { KeyboardEvent, ReactNode, useMemo, useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { useTranslation } from "react-i18next";
import NicknameAutocomplete from "../../components/NicknameAutocomplete";
import { images } from "../../constants/images";
import { summarizeServers } from "../../utils/serverDisplay";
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
import { useModalPresence } from "../../hooks/useModalPresence";
import {
  exportFavoriteListFile,
  importFavoriteListFile,
} from "../../utils/game";
import { fetchServers, languageFilters } from "../../utils/helpers";
import { queryServer } from "../../utils/query";
import { copyServerInfo } from "../../utils/serverInfo";
import { handleTabListKeyDown } from "../../utils/tabKeyboard";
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
  LegacyText,
  LegacyTextInput,
  legacyInput,
} from "./Controls";
import { LegacyView, legacyColor as color, webStyle } from "./styles";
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
  const { nickName, recentNicknames, setNickName, removeRecentNickname } =
    useSettings();
  const {
    favorites,
    removeFromFavorites,
    addToFavorites,
    clearRecentlyJoined,
  } = usePersistentServers();
  const { showPrompt, setServer } = useJoinServerPrompt();
  const { nativeAppVersion, version } = useAppState();
  const { themePreference, cycleTheme } = useTheme();
  const [dialog, setDialog] = useState<"search" | "about" | null>(null);
  const { mounted: dialogMounted, closing: dialogClosing } = useModalPresence(
    dialog !== null
  );
  const lastDialog = useRef<"search" | "about">("search");
  if (dialog) lastDialog.current = dialog;
  const [inspector, setInspector] = useState(true);
  const [status, setStatus] = useState(true);
  const [width, setWidth] = useState(0.3);
  const [height, setHeight] = useState(0.55);
  const [toolbarTabStop, setToolbarTabStop] = useState(0);
  const isFavorite =
    selected &&
    favorites.some(
      (row) => getServerEndpoint(row) === getServerEndpoint(selected)
    );
  const summary = useMemo(() => {
    return summarizeServers(rows, i18n.resolvedLanguage ?? "en");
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
          label: `${t("theme_color_mode")}: ${t(`theme_${themePreference}`)}`,
          run: cycleTheme,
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

  const toolbarCommands = [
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
  ];
  const toolbarCandidate = toolbarCommands[toolbarTabStop];
  const activeToolbarTabStop =
    toolbarCandidate && !toolbarCandidate.disabled
      ? toolbarTabStop
      : Math.max(
          0,
          toolbarCommands.findIndex((command) => !command.disabled)
        );

  function handleToolbarKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>(
        "button:not([disabled])"
      )
    );
    if (buttons.length === 0) return;
    const current = buttons.indexOf(
      document.activeElement as HTMLButtonElement
    );
    if (current < 0) return;

    let next = current;
    if (event.key === "ArrowLeft")
      next = (current - 1 + buttons.length) % buttons.length;
    else if (event.key === "ArrowRight") next = (current + 1) % buttons.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = buttons.length - 1;

    event.preventDefault();
    event.stopPropagation();
    buttons[next]?.focus();
  }

  return (
    <View role="main" style={styles.browser}>
      <View style={[styles.bar, styles.navigation]}>
        <MenuBar menus={menus} />
      </View>
      <View style={[styles.bar, styles.toolbar]}>
        <LegacyView
          role="toolbar"
          aria-label={t("legacy_server_actions")}
          style={styles.toolbarCommands}
          onKeyDown={handleToolbarKeyDown}
        >
          {toolbarCommands.map((command, commandIndex) => {
            const divider = command.separator || command === add;
            return (
              <LegacyButton
                key={command.label}
                disabled={command.disabled}
                title={command.label}
                aria-label={command.label}
                tabIndex={
                  commandIndex === activeToolbarTabStop && !command.disabled
                    ? 0
                    : -1
                }
                onFocus={() => setToolbarTabStop(commandIndex)}
                style={{
                  ...toolbarButton,
                  ...(divider && { marginInlineStart: 6 }),
                }}
                hoverStyle={toolbarHover}
                onClick={command.run}
              >
                {divider && <View style={styles.toolbarDivider} />}
                <CommandIcon command={command} />
              </LegacyButton>
            );
          })}
        </LegacyView>
        <View style={styles.nickname}>
          <label htmlFor="legacy-nickname" style={{ color: color.quiet }}>
            {t("nickname")}
          </label>
          <NicknameAutocomplete
            inline
            id="legacy-nickname"
            value={nickName}
            onChange={setNickName}
            suggestions={recentNicknames}
            onRemove={removeRecentNickname}
            ariaLabel={t("nickname")}
            style={{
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
      <View id="legacy-workspace" style={styles.workspace}>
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
              id="legacy-sidebar"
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
      <LegacyView
        role="tablist"
        aria-label={t("legacy_servers")}
        style={styles.tabs}
        onKeyDown={(event) =>
          handleTabListKeyDown(
            event,
            tabs.map(({ value }) => value),
            listType,
            setListType
          )
        }
      >
        {tabs.map(({ value, label }) => {
          const selected = listType === value;
          return (
            <LegacyButton
              key={value}
              role="tab"
              aria-selected={selected}
              tabIndex={0}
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
      </LegacyView>
      {status && (
        <View style={styles.status}>
          <LegacyText role="status" style={styles.statusText}>
            {t("legacy_totals", summary)}
          </LegacyText>
        </View>
      )}
      {dialogMounted && (
        <Dialog
          title={t(
            lastDialog.current === "search" ? "legacy_find" : "legacy_about"
          )}
          onClose={() => setDialog(null)}
          closing={dialogClosing}
        >
          {lastDialog.current === "search" ? (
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
  toolbarCommands: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  toolbarDivider: {
    position: "absolute",
    top: 0,
    bottom: 0,
    start: -5,
    width: 1,
    backgroundColor: color.edge,
    pointerEvents: "none",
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
