import { shell } from "@tauri-apps/api";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { useTranslation } from "react-i18next";
import { useGenericTempState } from "../../states/genericStates";
import {
  SideListPane,
  useServerInfoSelection,
} from "../../states/serverInfoSelection";
import { useTheme } from "../../states/theme";
import RemoteImage from "../../components/RemoteImage";
import { checkLanguage, languageFilters } from "../../utils/helpers";
import { copyServerAddress } from "../../utils/serverInfo";
import {
  MISSING_SERVER_VALUE,
  formatServerPing,
  formatServerValue,
  getServerBannerUrls,
} from "../../utils/serverDisplay";
import { getServerEndpoint, Server } from "../../utils/types";
import { validateWebUrl } from "../../utils/validation";
import WebPressable from "../../components/WebPressable";
import PingChart from "../PingChart";
import {
  LegacyCheck,
  LegacyLink,
  LegacyText,
  LegacyTooltip,
  legacyInput,
} from "./Controls";
import Splitter from "./Splitter";
import {
  LegacyView,
  legacyColor as color,
  legacyInputStyle,
  webStyle,
} from "./styles";

function serverWebsite(server?: Server) {
  const url = server?.rules?.weburl;
  if (!url || !validateWebUrl(url)) return;
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

export function Details({
  server,
  showWebsite = false,
}: {
  server?: Server;
  showWebsite?: boolean;
}) {
  const { t } = useTranslation();
  const address = server && getServerEndpoint(server);
  const discord = server?.omp?.discordInvite;
  const website = showWebsite ? serverWebsite(server) : undefined;
  const mode = formatServerValue(server?.gameMode);
  const language = formatServerValue(server?.language);
  const label = (text: string) => (
    <LegacyText style={styles.detailLabel}>{text}</LegacyText>
  );
  return (
    <View style={styles.details}>
      {label(t("address"))}
      <View>
        {address ? (
          <LegacyLink
            title={t("copy")}
            onPress={() => copyServerAddress(server)}
          >
            {address} {"  "}⧉
          </LegacyLink>
        ) : (
          <LegacyText>{MISSING_SERVER_VALUE}</LegacyText>
        )}
      </View>
      {label(t("players"))}
      <LegacyText>
        {server
          ? `${server.playerCount} / ${server.maxPlayers}`
          : MISSING_SERVER_VALUE}
      </LegacyText>
      {label(t("ping"))}
      <LegacyText>{formatServerPing(server?.ping, true)}</LegacyText>
      {label(t("mode"))}
      <LegacyTooltip title={mode === MISSING_SERVER_VALUE ? undefined : mode}>
        <LegacyText numberOfLines={1}>{mode}</LegacyText>
      </LegacyTooltip>
      {label(t("legacy_language"))}
      <LegacyText numberOfLines={1}>{language}</LegacyText>
      {website && (
        <>
          {label(t("legacy_website"))}
          <LegacyLink onPress={() => shell.open(website)}>
            {server?.rules.weburl}
          </LegacyLink>
        </>
      )}
      {discord && validateWebUrl(discord) && (
        <>
          {label("Discord")}
          <LegacyLink onPress={() => shell.open(discord)}>
            {t("join_discord")}
          </LegacyLink>
        </>
      )}
    </View>
  );
}

export function Inspector({ server }: { server?: Server }) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const { searchData, setSearchData } = useGenericTempState();
  const [languageDraft, setLanguageDraft] = useState<string>();

  function applyLanguageFilter() {
    if (languageDraft === undefined) return;
    const input = languageDraft
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const languages = languageFilters
      .filter(({ name }) =>
        input.some(
          (part) =>
            part.toLowerCase() === name.toLowerCase() ||
            checkLanguage(part, name)
        )
      )
      .map(({ name }) => name);
    setSearchData("languages", languages);
    setLanguageDraft(undefined);
  }

  return (
    <View
      style={[
        styles.inspector,
        width <= 800 && styles.narrow,
        width <= 640 && styles.twoColumns,
      ]}
    >
      <View
        style={styles.fieldset}
        role="group"
        aria-label={t("legacy_filter")}
      >
        <LegacyText style={styles.legend}>{t("legacy_filter")}</LegacyText>
        <View style={styles.filters}>
          <View id="legacy-filter-edits" style={styles.filterEdits}>
            <View style={styles.filterEdit}>
              <LegacyText>{t("mode")}</LegacyText>
              <LegacyTooltip title={t("search_for_server_hostname_mode")}>
                <TextInput
                  aria-label={t("mode")}
                  style={[legacyInput, styles.filterInput]}
                  value={searchData.query}
                  onChangeText={(text) => setSearchData("query", text)}
                />
              </LegacyTooltip>
            </View>
            <label style={{ display: "grid", gap: 2 }}>
              <LegacyText>{t("legacy_language")}</LegacyText>
              <input
                style={{
                  ...legacyInputStyle,
                  width: "100%",
                  minHeight: 0,
                  height: 16,
                  padding: "0 2px",
                  borderRadius: 0,
                }}
                value={languageDraft ?? searchData.languages.join(", ")}
                list="legacy-language-suggestions"
                onChange={(event) => {
                  const text = event.target.value;
                  const known = languageFilters.find(
                    ({ name }) => name === text
                  );
                  if (known || !text) {
                    setSearchData("languages", known ? [known.name] : []);
                    setLanguageDraft(undefined);
                  } else {
                    setLanguageDraft(text);
                  }
                }}
                onBlur={applyLanguageFilter}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.currentTarget.blur();
                }}
              />
              <datalist id="legacy-language-suggestions">
                {languageFilters.map(({ name }) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </label>
          </View>
          <View style={styles.checks}>
            <LegacyCheck
              checked={searchData.notFull}
              onChange={(value) => setSearchData("notFull", value)}
            >
              {t("filter_not_full_servers")}
            </LegacyCheck>
            <LegacyCheck
              checked={searchData.nonEmpty}
              onChange={(value) => setSearchData("nonEmpty", value)}
            >
              {t("legacy_not_empty")}
            </LegacyCheck>
            <LegacyCheck
              checked={searchData.unpassworded}
              onChange={(value) => setSearchData("unpassworded", value)}
            >
              {t("legacy_no_password")}
            </LegacyCheck>
          </View>
        </View>
      </View>
      <View style={styles.fieldset}>
        <LegacyText style={styles.legend} numberOfLines={1}>
          {server?.hostname
            ? t("legacy_server_info_selected", { name: server.hostname })
            : t("legacy_server_info")}
        </LegacyText>
        <Details server={server} />
      </View>
      {width > 640 && (
        <View style={styles.ping}>
          <PingChart containerStyle={{ width: "100%", height: 78 }} />
        </View>
      )}
    </View>
  );
}

function SideTable({
  heading,
  rows,
  rules = false,
}: {
  heading: [string, string];
  rows: [string, string | number][];
  rules?: boolean;
}) {
  const columns = rules ? styles.ruleColumns : styles.playerColumns;
  const pane: SideListPane = rules ? "rules" : "players";
  const sideSelection = useServerInfoSelection((state) => state.sideSelection);
  const selectSideItem = useServerInfoSelection(
    (state) => state.selectSideItem
  );
  const setActivePane = useServerInfoSelection((state) => state.setActivePane);
  const selectedIndex = sideSelection?.pane === pane ? sideSelection.index : -1;

  return (
    <LegacyView
      id={`legacy-${pane}-section`}
      style={styles.side}
      onClick={(event) => {
        const target = event.target as Element;
        if (
          target instanceof Element &&
          target.closest(`[id^="legacy-${pane}-row-"]`)
        )
          return;
        setActivePane(pane);
        useServerInfoSelection.getState().clearSideSelection();
      }}
    >
      <ScrollView
        id={rules ? "legacy-rules-list" : undefined}
        style={styles.sideScroll}
        stickyHeaderIndices={[0]}
        role="table"
      >
        <View style={[columns, styles.sideHeading]} role="row">
          <LegacyText
            role="columnheader"
            style={styles.sideCell}
            numberOfLines={1}
          >
            {heading[0]}
          </LegacyText>
          <LegacyText
            role="columnheader"
            style={[styles.sideCell, styles.secondCell]}
            numberOfLines={1}
          >
            {heading[1]}
          </LegacyText>
        </View>
        {rows.map(([key, value], index) => {
          const selected = index === selectedIndex;
          return (
            <WebPressable
              key={index}
              id={`legacy-${pane}-row-${index}`}
              role="row"
              tabIndex={selected || (selectedIndex < 0 && index === 0) ? 0 : -1}
              style={({ hovered }: { hovered?: boolean; pressed: boolean }) => [
                columns,
                index % 2 === 1 && styles.sideStripe,
                hovered && !selected && { backgroundColor: color.hover },
                selected && { backgroundColor: color.selection },
                webStyle({ cursor: "default", outlineStyle: "none" }),
              ]}
              onPress={() => selectSideItem(pane, index)}
              onFocus={() => {
                setActivePane(pane);
                if (!selected) selectSideItem(pane, index);
              }}
            >
              <LegacyTooltip title={key}>
                <LegacyText
                  role="cell"
                  style={[styles.sideCell, selected && styles.sideSelectedText]}
                  numberOfLines={1}
                >
                  {key}
                </LegacyText>
              </LegacyTooltip>
              <LegacyTooltip title={rules ? String(value) : undefined}>
                <LegacyText
                  role="cell"
                  style={[
                    styles.sideCell,
                    styles.secondCell,
                    selected && styles.sideSelectedText,
                  ]}
                  numberOfLines={1}
                >
                  {value}
                </LegacyText>
              </LegacyTooltip>
            </WebPressable>
          );
        })}
      </ScrollView>
    </LegacyView>
  );
}

export function SideLists({
  server,
  ratio,
  setRatio,
}: {
  server?: Server;
  ratio: number;
  setRatio: (ratio: number) => void;
}) {
  const { t } = useTranslation();
  const webUrl = serverWebsite(server);
  const themeType = useTheme((state) => state.themeType);
  const bannerUrls = getServerBannerUrls(server, themeType === "dark");
  const bannerImage = bannerUrls.length > 0 && (
    <RemoteImage
      src={bannerUrls[0]}
      fallbackSrc={bannerUrls[1]}
      style={styles.banner}
    />
  );

  return (
    <View style={styles.side}>
      <View style={[styles.detailPane, { flexBasis: `${ratio * 100}%` }]}>
        <SideTable
          heading={[t("player"), t("score")]}
          rows={server?.players.map(({ name, score }) => [name, score]) ?? []}
        />
      </View>
      <Splitter
        axis="y"
        name={t("legacy_resize_players")}
        value={ratio}
        min={0.25}
        max={0.75}
        initial={0.55}
        onChange={setRatio}
      />
      <View style={[styles.detailPane, styles.rules]}>
        <SideTable
          rules
          heading={[t("rule"), t("value")]}
          rows={Object.entries(server?.rules ?? {})}
        />
        {(bannerUrls.length > 0 || webUrl) && (
          <View id="legacy-rules-footer" style={styles.rulesFooter}>
            {bannerImage &&
              (webUrl ? (
                <Pressable
                  role="button"
                  aria-label={t("legacy_website")}
                  onPress={() => shell.open(webUrl)}
                  style={webStyle({ cursor: "pointer" })}
                >
                  {bannerImage}
                </Pressable>
              ) : (
                bannerImage
              ))}
            {webUrl && (
              <View style={styles.website}>
                <LegacyLink onPress={() => shell.open(webUrl)}>
                  {server?.rules.weburl}
                </LegacyLink>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  inspector: webStyle({
    display: "grid",
    gridTemplateColumns: "238px minmax(165px, 1fr) minmax(165px, 36%)",
    gap: 6,
    paddingTop: 6,
    paddingRight: 5,
    paddingBottom: 3,
    paddingLeft: 2,
    borderTopWidth: 1,
    borderTopColor: color.edge,
    backgroundColor: color.surface,
  }),
  narrow: { gap: 4, paddingHorizontal: 4 },
  twoColumns: webStyle({ gridTemplateColumns: "1fr 1fr" }),
  fieldset: {
    minWidth: 0,
    paddingTop: 8,
    paddingHorizontal: 6,
    paddingBottom: 5,
    borderWidth: 1,
    borderColor: color.softEdge,
    backgroundColor: color.surface,
  },
  legend: {
    position: "absolute",
    top: -8,
    left: 5,
    maxWidth: "95%",
    paddingHorizontal: 4,
    backgroundColor: color.surface,
  },
  filters: webStyle({
    display: "grid",
    gridTemplateColumns: "minmax(92px, 120px) minmax(0, 1fr)",
    columnGap: 7,
  }),
  filterEdits: { rowGap: 6 },
  filterEdit: { rowGap: 2 },
  filterInput: {
    height: 16,
    minHeight: 0,
    borderRadius: 0,
    paddingVertical: 0,
    paddingHorizontal: 2,
  },
  checks: { justifyContent: "flex-end", gap: 5 },
  details: webStyle({
    display: "grid",
    gridTemplateColumns: "max-content minmax(0, 1fr)",
    alignItems: "center",
    gap: "2px 7px",
  }),
  detailLabel: { fontWeight: "600", color: color.quiet },
  ping: { minWidth: 0, alignSelf: "center", backgroundColor: color.surface },
  side: { flex: 1, minWidth: 0, minHeight: 0 },
  detailPane: { minHeight: 0, backgroundColor: color.field },
  sideScroll: { flex: 1, minHeight: 0 },
  playerColumns: webStyle({
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) calc(36% + 11px)",
  }),
  ruleColumns: webStyle({
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) calc(58% + 11px)",
  }),
  sideHeading: {
    backgroundColor: color.field,
    borderBottomWidth: 1,
    borderBottomColor: color.softEdge,
  },
  sideCell: {
    minWidth: 0,
    lineHeight: 19,
    height: 21,
    paddingHorizontal: 5,
    paddingTop: 1,
    textAlign: "left",
  },
  secondCell: { borderStartWidth: 1, borderStartColor: color.softEdge },
  sideStripe: { backgroundColor: color.stripe },
  sideSelectedText: { color: "white" },
  rules: { flex: 1 },
  rulesFooter: { flexShrink: 0 },
  banner: { width: "100%", height: 48 },
  website: { alignItems: "center", marginVertical: 4 },
});
