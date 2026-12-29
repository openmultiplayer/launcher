import { shell } from "@tauri-apps/api";
import { t } from "i18next";
import { useMemo } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Icon from "../../components/Icon";
import Text from "../../components/Text";
import {
  defaultAppearance,
  defaultSize,
  serverAccents,
} from "../../constants/defaultAppearance";
import { images } from "../../constants/images";
import { usePersistentServers, useServers } from "../../states/servers";
import { useTheme } from "../../states/theme";
import { copyServerAddress } from "../../utils/serverInfo";
import { PING_TIMEOUT_VALUE } from "../../utils/query";
import { validateWebUrl } from "../../utils/validation";
import Chart from "../PingChart";

const BottomBar = () => {
  const { selected: server } = useServers();
  const { favorites, addToFavorites, removeFromFavorites } =
    usePersistentServers();
  const { theme, themeType } = useTheme();
  const ui = defaultAppearance[themeType];
  const accents = serverAccents[themeType];

  const favorited = useMemo(() => {
    const find = favorites.find(
      (fav) => server && fav.ip === server.ip && fav.port == server.port
    );
    return find !== undefined;
  }, [server, favorites]);

  const discordInvite = useMemo(() => {
    if (server && server.omp && server.omp.discordInvite) {
      if (validateWebUrl(server.omp.discordInvite)) {
        return server.omp.discordInvite;
      }
    }
    return "";
  }, [server]);

  if (!server) {
    return null;
  }

  const badgeSurface = {
    backgroundColor: ui.selected,
    boxShadow: server.usingOmp ? `0 0 7px ${accents.badgeGlow}` : undefined,
  };
  const iconTile = [styles.iconTile, { backgroundColor: ui.selected }];

  return (
    <View style={[styles.dock, { borderTopColor: ui.edge }]}>
      <View style={styles.info}>
        <View style={styles.row}>
          <View style={[styles.iconTile, styles.badge, badgeSurface]}>
            <Icon
              title={server.usingOmp ? t("openmp_server") : ""}
              image={server.usingOmp ? images.icons.omp : images.icons.internet}
              size={18}
            />
          </View>
          <Text semibold color={theme.textPrimary} style={styles.name}>
            {server.hostname}
          </Text>
        </View>
        <View style={styles.metadata}>
          <View style={styles.column}>
            <View style={styles.meta}>
              <Text color={theme.textSecondary} style={styles.address}>
                {server.ip}:{server.port}
              </Text>
              <TouchableOpacity
                style={[
                  styles.copy,
                  {
                    borderColor: accents.copyFill,
                    backgroundColor: accents.copyFill,
                  },
                ]}
                onPress={() => copyServerAddress(server)}
              >
                <Text semibold color={accents.copyInk} style={styles.small}>
                  {t("copy")}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={styles.meta}>
              <View style={iconTile}>
                <Icon
                  title={t("players")}
                  image={images.icons.nickname}
                  size={13}
                  color={theme.textSecondary}
                />
              </View>
              <Text color={theme.textSecondary} style={styles.number}>
                {server.playerCount}/{server.maxPlayers}
              </Text>
            </View>
          </View>
          <View style={styles.column}>
            <View style={styles.meta}>
              <View style={iconTile}>
                <Icon
                  title={t("mode")}
                  image={images.icons.mode}
                  size={14}
                  color={theme.textSecondary}
                />
              </View>
              <Text color={theme.textSecondary} style={styles.truncate}>
                {server.gameMode || "—"}
              </Text>
            </View>
            {!!server.language && (
              <View style={styles.meta}>
                <View style={iconTile}>
                  <Icon
                    image={images.icons.language}
                    size={14}
                    color={theme.textSecondary}
                  />
                </View>
                <Text color={theme.textSecondary} style={styles.truncate}>
                  {server.language}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>
      <View style={styles.actionColumn}>
        <View style={styles.actions}>
          {discordInvite.length > 0 && (
            <TouchableOpacity
              style={[
                styles.action,
                {
                  borderColor: serverAccents.discord,
                  backgroundColor: serverAccents.discord,
                },
              ]}
              onPress={() => shell.open(discordInvite)}
            >
              <Icon
                svg
                image={images.icons.discord}
                size={15}
                color="#FFFFFF"
              />
              <Text semibold color="white" style={styles.truncate}>
                {t("join_discord")}
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[
              styles.action,
              {
                borderColor: theme.primary,
                backgroundColor: theme.primary,
              },
            ]}
            onPress={() => {
              if (favorited) {
                removeFromFavorites(server);
              } else {
                addToFavorites(server);
              }
            }}
          >
            <Icon
              svg
              image={favorited ? images.icons.favRemove : images.icons.favAdd}
              size={15}
              color={favorited ? serverAccents.removeIconOnPurple : "#FFFFFF"}
            />
            <Text semibold color="white" style={styles.truncate}>
              {favorited ? t("remove_from_favorites") : t("add_to_favorites")}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.chart}>
        <View style={styles.chartHeader}>
          <Text semibold color={theme.textSecondary} style={styles.small}>
            {t("ping")}
          </Text>
          <Text semibold color={ui.accent} style={styles.number}>
            {server.ping > 0 && server.ping < PING_TIMEOUT_VALUE
              ? `${server.ping} ms`
              : "—"}
          </Text>
        </View>
        <Chart containerStyle={styles.plot} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  dock: {
    width: "100%",
    height: 92,
    paddingTop: 9,
    marginTop: 10,
    borderTopWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  info: { flex: 1, minWidth: 0, gap: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 5, minWidth: 0 },
  iconTile: {
    width: 22,
    height: 22,
    padding: 4,
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: { width: 26, height: 26, borderRadius: 6 },
  name: { fontSize: 16, flexShrink: 1, minWidth: 0 },
  metadata: { flexDirection: "row", gap: 12 },
  column: { flex: 1, minWidth: 0 },
  meta: {
    height: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minWidth: 0,
  },
  address: {
    fontVariant: ["tabular-nums"],
    fontSize: 13,
    flexShrink: 1,
    minWidth: 0,
  },
  copy: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  small: { fontSize: 12 },
  number: { fontSize: 12, fontVariant: ["tabular-nums"] },
  actionColumn: { width: 198, alignItems: "flex-start" },
  actions: { maxWidth: "100%", gap: 5 },
  action: {
    height: 30,
    paddingHorizontal: 8,
    gap: 7,
    borderRadius: defaultSize.radius,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  truncate: { fontSize: 13, flexShrink: 1, minWidth: 0 },
  chart: { width: defaultSize.inspectorWidth, gap: 4 },
  chartHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  plot: { width: "100%", height: 56 },
});

export default BottomBar;
