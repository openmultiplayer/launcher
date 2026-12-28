import { shell } from "@tauri-apps/api";
import { useMemo } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
  type TextStyle,
} from "react-native";
import { useTranslation } from "react-i18next";
import Icon from "../../../components/Icon";
import RemoteImage from "../../../components/RemoteImage";
import Text from "../../../components/Text";
import WebPressable from "../../../components/WebPressable";
import {
  defaultAppearance,
  defaultSize,
  serverAccents,
} from "../../../constants/defaultAppearance";
import { images } from "../../../constants/images";
import { useServers } from "../../../states/servers";
import { useTheme } from "../../../states/theme";
import { validateWebUrl } from "../../../utils/validation";
import { getServerBannerUrls } from "../../../utils/serverDisplay";
import {
  SideListPane,
  useServerInfoSelection,
} from "../../../states/serverInfoSelection";
import { LegacyView, webStyle } from "../../Legacy/styles";

interface InfoTableProps {
  heading: readonly [string, string];
  rows: [string, string | number][];
  pane: SideListPane;
  numeric?: boolean;
  emptyMessage?: string;
}

function InfoTable({
  heading,
  rows,
  pane,
  numeric,
  emptyMessage,
}: InfoTableProps) {
  const { theme, themeType } = useTheme();
  const ui = defaultAppearance[themeType];
  const accents = serverAccents[themeType];
  const sideSelection = useServerInfoSelection((state) => state.sideSelection);
  const selectSideItem = useServerInfoSelection(
    (state) => state.selectSideItem
  );
  const setActivePane = useServerInfoSelection((state) => state.setActivePane);
  const clearSideSelection = useServerInfoSelection(
    (state) => state.clearSideSelection
  );
  const selectedIndex = sideSelection?.pane === pane ? sideSelection.index : -1;

  return (
    <LegacyView
      id={`info-${pane}-section`}
      style={styles.section}
      onClick={(event) => {
        const target = event.target as Element;
        if (
          target instanceof Element &&
          target.closest(`[id^="info-${pane}-row-"]`)
        )
          return;
        setActivePane(pane);
        clearSideSelection();
      }}
    >
      <View
        style={[
          styles.heading,
          {
            backgroundColor: theme.itemBackgroundColor,
            borderBottomColor: ui.edge,
          },
        ]}
      >
        <Text semibold color={theme.textSecondary} style={styles.key}>
          {heading[0]}
        </Text>
        <Text semibold color={theme.textSecondary} style={styles.columnHeading}>
          {heading[1]}
        </Text>
      </View>
      {emptyMessage && rows.length === 0 ? (
        <View style={styles.empty}>
          <Text
            color={theme.textSecondary}
            numberOfLines={2}
            style={styles.emptyText}
          >
            {emptyMessage}
          </Text>
        </View>
      ) : (
        <FlatList
          id={themeType === "dark" ? "scroll" : "scroll-light"}
          data={rows}
          keyExtractor={(_, index) => String(index)}
          getItemLayout={(_, index) => ({
            length: 25,
            offset: 25 * index,
            index,
          })}
          renderItem={({ item: [name, value], index }) => {
            const selected = index === selectedIndex;
            return (
              <WebPressable
                id={`info-${pane}-row-${index}`}
                aria-selected={selected}
                tabIndex={
                  selected || (selectedIndex < 0 && index === 0) ? 0 : -1
                }
                onPress={() => selectSideItem(pane, index)}
                onFocus={() => {
                  setActivePane(pane);
                  if (!selected) selectSideItem(pane, index);
                }}
                style={({
                  hovered,
                }: {
                  hovered?: boolean;
                  pressed: boolean;
                }) => [
                  styles.row,
                  index % 2 === 1 && {
                    backgroundColor: theme.textInputBackgroundColor,
                  },
                  selected && { backgroundColor: accents.selectedRow },
                  hovered && !selected && { backgroundColor: ui.hover },
                  webStyle({ cursor: "default", outlineStyle: "none" }),
                ]}
              >
                <Text color={theme.textPrimary} style={styles.key}>
                  {name}
                </Text>
                <div
                  title={String(value)}
                  style={{ minWidth: 0, maxWidth: "55%" }}
                >
                  <Text
                    color={
                      selected ? accents.selectedMetadata : theme.textSecondary
                    }
                    style={[styles.value, numeric && styles.number]}
                  >
                    {value}
                  </Text>
                </div>
              </WebPressable>
            );
          }}
        />
      )}
    </LegacyView>
  );
}

export default function ServerInfo() {
  const { t } = useTranslation();
  const { theme, themeType } = useTheme();
  const ui = defaultAppearance[themeType];
  const { selected } = useServers();
  const bannerUrls = getServerBannerUrls(selected, themeType === "dark");

  const webUrl =
    selected && validateWebUrl(selected.rules.weburl)
      ? selected.rules.weburl
      : "";
  const players = useMemo<[string, number][]>(
    () => selected?.players.map(({ name, score }) => [name, score]) ?? [],
    [selected?.players]
  );
  const rules = useMemo(
    () => Object.entries(selected?.rules ?? {}),
    [selected?.rules]
  );

  return (
    <View style={[styles.inspector, { backgroundColor: theme.secondary }]}>
      {!selected ? (
        <View style={styles.empty}>
          <Text
            color={theme.textSecondary}
            numberOfLines={2}
            style={styles.emptyText}
          >
            {t("browser_select_server")}
          </Text>
        </View>
      ) : (
        <>
          <InfoTable
            heading={[t("player"), t("score")]}
            rows={players}
            pane="players"
            numeric
            emptyMessage={t("browser_no_player_list")}
          />
          <View style={[styles.divider, { backgroundColor: ui.edge }]} />
          <InfoTable
            heading={[t("rule"), t("value")]}
            rows={rules}
            pane="rules"
          />
          {(bannerUrls.length > 0 || webUrl) && (
            <View style={[styles.footer, { borderTopColor: ui.edge }]}>
              <div title={webUrl}>
                <Pressable
                  disabled={!webUrl}
                  aria-label={webUrl || undefined}
                  style={styles.website}
                  onPress={() =>
                    shell.open(
                      webUrl.includes("http") ? webUrl : "https://" + webUrl
                    )
                  }
                >
                  {bannerUrls.length > 0 && (
                    <RemoteImage
                      src={bannerUrls[0]}
                      fallbackSrc={bannerUrls[1]}
                      style={styles.banner}
                    />
                  )}
                  {webUrl && (
                    <View style={styles.link}>
                      <Icon
                        svg
                        image={images.icons.link}
                        size={14}
                        color={ui.accent}
                      />
                      <Text color={ui.accent} style={styles.linkText}>
                        {webUrl}
                      </Text>
                    </View>
                  )}
                </Pressable>
              </div>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  inspector: {
    width: defaultSize.inspectorWidth,
    minHeight: 0,
    borderRadius: defaultSize.panelRadius,
    overflow: "hidden",
  },
  empty: { flex: 1, justifyContent: "center", paddingHorizontal: 16 },
  emptyText: { textAlign: "center", fontSize: 13 },
  section: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minHeight: 0 },
  heading: {
    height: 30,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    borderBottomWidth: 1,
  },
  row: {
    height: 25,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    gap: 8,
  },
  key: { flex: 1, minWidth: 0, fontSize: 13 },
  columnHeading: { fontSize: 13 },
  value: webStyle({ display: "block", fontSize: 13, textAlign: "right" }),
  number: {
    fontVariant: "tabular-nums" as unknown as TextStyle["fontVariant"],
  },
  divider: { height: 1 },
  footer: { flexShrink: 0, padding: 8, borderTopWidth: 1 },
  website: { gap: 5 },
  banner: { width: "100%", height: 50, borderRadius: defaultSize.radius },
  link: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  linkText: { fontSize: 12, flexShrink: 1, minWidth: 0 },
});
