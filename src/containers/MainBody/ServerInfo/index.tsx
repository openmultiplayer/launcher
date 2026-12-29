import { shell } from "@tauri-apps/api";
import { useMemo } from "react";
import { FlatList, Image, Pressable, StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import Icon from "../../../components/Icon";
import Text from "../../../components/Text";
import {
  defaultAppearance,
  defaultSize,
} from "../../../constants/defaultAppearance";
import { images } from "../../../constants/images";
import { useServers } from "../../../states/servers";
import { useTheme } from "../../../states/theme";
import { validateWebUrl } from "../../../utils/validation";

interface InfoTableProps {
  heading: readonly [string, string];
  rows: [string, string | number][];
  numeric?: boolean;
  emptyMessage?: string;
}

function InfoTable({ heading, rows, numeric, emptyMessage }: InfoTableProps) {
  const { theme, themeType } = useTheme();
  const ui = defaultAppearance[themeType];

  return (
    <View style={styles.section}>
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
          renderItem={({ item: [name, value], index }) => (
            <View
              style={[
                styles.row,
                index % 2 === 1 && {
                  backgroundColor: theme.textInputBackgroundColor,
                },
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
                  color={theme.textSecondary}
                  style={[styles.value, numeric && styles.number]}
                >
                  {value}
                </Text>
              </div>
            </View>
          )}
        />
      )}
    </View>
  );
}

export default function ServerInfo() {
  const { t } = useTranslation();
  const { theme, themeType } = useTheme();
  const ui = defaultAppearance[themeType];
  const { selected } = useServers();

  const webUrl =
    selected && validateWebUrl(selected.rules.weburl)
      ? selected.rules.weburl
      : "";
  const bannerUrl =
    themeType === "dark"
      ? selected?.omp?.bannerDark || selected?.omp?.bannerLight
      : selected?.omp?.bannerLight || selected?.omp?.bannerDark;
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
            numeric
            emptyMessage={t("browser_no_player_list")}
          />
          <View style={[styles.divider, { backgroundColor: ui.edge }]} />
          <InfoTable heading={[t("rule"), t("value")]} rows={rules} />
          {(bannerUrl || webUrl) && (
            <View style={[styles.footer, { borderTopColor: ui.edge }]}>
              <div title={webUrl}>
                <Pressable
                  disabled={!webUrl}
                  accessibilityLabel={webUrl || undefined}
                  style={styles.website}
                  onPress={() =>
                    shell.open(
                      webUrl.includes("http") ? webUrl : "https://" + webUrl
                    )
                  }
                >
                  {bannerUrl && (
                    <Image
                      source={{ uri: bannerUrl }}
                      style={styles.banner}
                      resizeMode="cover"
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
  value: { fontSize: 13, textAlign: "right" },
  number: { fontVariant: ["tabular-nums"] },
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
