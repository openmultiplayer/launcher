import { t } from "i18next";
import { memo, useCallback, useMemo } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import Icon from "../../../components/Icon";
import HoverPressable, { tintHover } from "../../../components/HoverPressable";
import Text from "../../../components/Text";
import { images } from "../../../constants/images";
import {
  defaultAppearance,
  defaultSize,
  serverAccents,
} from "../../../constants/defaultAppearance";
import { useAddThirdPartyServerModal } from "../../../states/addThirdPartyServerModal";
import {
  useGenericPersistentState,
  useGenericTempState,
} from "../../../states/genericStates";
import { useJoinServerPrompt } from "../../../states/joinServerPrompt";
import { usePersistentServers, useServers } from "../../../states/servers";
import { useTheme } from "../../../states/theme";
import { sc } from "../../../utils/sizeScaler";
import { Log } from "../../../utils/logger";

interface ActionIconProps {
  icon: string;
  onPress: () => void;
  buttonColor?: string;
  iconColor: string;
  iconSize: number;
  title: string;
  svg?: boolean;
  label?: string;
}

const ActionIcon = memo<ActionIconProps>(
  ({ icon, onPress, buttonColor, iconColor, iconSize, title, svg, label }) => {
    const { themeType } = useTheme();
    const ui = defaultAppearance[themeType];
    return (
      <HoverPressable
        style={[
          styles.control,
          !!label && styles.primaryAction,
          { backgroundColor: buttonColor ?? ui.controlFill },
          !!buttonColor && {
            borderWidth: 1,
            borderColor: buttonColor,
          },
        ]}
        hoverStyle={buttonColor ? tintHover : undefined}
        aria-label={title}
        onPress={onPress}
      >
        <Icon
          svg={svg}
          title={title}
          image={icon}
          size={iconSize}
          color={iconColor}
        />
        {label && (
          <Text semibold color={iconColor} style={styles.actionLabel}>
            {label}
          </Text>
        )}
      </HoverPressable>
    );
  }
);

const SearchBar = memo(() => {
  const { theme, themeType } = useTheme();
  const ui = defaultAppearance[themeType];
  const accents = serverAccents[themeType];
  const { listType } = useGenericTempState();
  const { filterMenu, showFilterMenu, searchData, setSearchData } =
    useGenericTempState();
  const searchQuery = searchData.query;
  const setSearchQuery = useCallback(
    (value: string) => setSearchData("query", value),
    [setSearchData]
  );
  const { sideLists, showSideLists } = useGenericPersistentState();
  const { selected } = useServers();
  const {
    favorites,
    removeFromFavorites,
    addToFavorites,
    clearRecentlyJoined,
  } = usePersistentServers();
  const { showPrompt, setServer } = useJoinServerPrompt();
  const { showAddThirdPartyServer } = useAddThirdPartyServerModal();
  // const refreshIconSpinAnim = useRef(new Animated.Value(0)).current;

  const showFiltersBadge = useMemo(() => {
    return (
      searchData.languages.length > 0 ||
      searchData.nonEmpty ||
      searchData.notFull ||
      searchData.ompOnly ||
      searchData.unpassworded ||
      searchData.sortMode !== "none" ||
      searchData.sortName !== "none" ||
      searchData.sortPing !== "none" ||
      searchData.sortPlayer !== "none"
    );
  }, [searchData]);

  const favorited = useMemo(() => {
    if (!selected) return false;
    return favorites.some(
      (fav) => fav.ip === selected.ip && fav.port === selected.port
    );
  }, [selected, favorites]);
  const playSelectedServer = useCallback(() => {
    if (!selected) return;

    try {
      setServer(selected);
      showPrompt(true);
    } catch (error) {
      Log.error("Error playing selected server:", error);
    }
  }, [selected, setServer, showPrompt]);

  const toggleFavorite = useCallback(() => {
    if (!selected) return;

    try {
      if (favorited) {
        removeFromFavorites(selected);
      } else {
        addToFavorites(selected);
      }
    } catch (error) {
      Log.error("Error toggling favorite:", error);
    }
  }, [selected, favorited, removeFromFavorites, addToFavorites]);

  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
  }, [setSearchQuery]);

  const handleFilterToggle = useCallback(() => {
    showFilterMenu(!filterMenu);
  }, [filterMenu, showFilterMenu]);

  const handleSideListsToggle = useCallback(() => {
    showSideLists(!sideLists);
  }, [sideLists, showSideLists]);

  const handleAddServer = useCallback(() => {
    showAddThirdPartyServer(true);
  }, [showAddThirdPartyServer]);

  const handleClearRecentlyJoined = useCallback(() => {
    try {
      clearRecentlyJoined();
    } catch (error) {
      Log.error("Error clearing recently joined:", error);
    }
  }, [clearRecentlyJoined]);

  return (
    <View style={styles.searchContainer}>
      <HoverPressable
        style={[
          styles.control,
          { backgroundColor: filterMenu ? ui.selected : ui.controlFill },
        ]}
        hoverStyle={filterMenu ? tintHover : undefined}
        onPress={handleFilterToggle}
      >
        <Icon
          svg
          title={t("filter_servers")}
          image={images.icons.filter}
          size={sc(16)}
          color={theme.textSecondary}
        />
        {showFiltersBadge && (
          <View style={[styles.badge, { backgroundColor: theme.primary }]} />
        )}
      </HoverPressable>
      <View
        id="default-search-field"
        style={[styles.inputContainer, { backgroundColor: ui.inputFill }]}
      >
        <View style={styles.searchIconContainer}>
          <Icon
            svg
            image={images.icons.search}
            size={sc(16)}
            color={theme.textSecondary}
          />
        </View>
        <TextInput
          placeholder={t("search_for_server_hostname_mode")}
          placeholderTextColor={theme.textSecondary}
          value={searchQuery}
          style={[styles.textInput, { color: theme.textPrimary }]}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <HoverPressable
            onPress={handleClearSearch}
            hoverStyle={tintHover}
            style={[
              styles.clearButton,
              { backgroundColor: theme.itemBackgroundColor },
            ]}
          >
            <Text size={2} color={theme.textPlaceholder}>
              ✖
            </Text>
          </HoverPressable>
        )}
      </View>
      <View style={styles.actionButtonsContainer}>
        {selected && (
          <>
            <ActionIcon
              title={t("play")}
              label={t("play")}
              icon={images.icons.play}
              iconSize={sc(22)}
              iconColor={"#FFFFFF"}
              buttonColor={theme.primary}
              onPress={playSelectedServer}
            />
            <ActionIcon
              title={
                favorited
                  ? t("remove_selected_server_from_favorites")
                  : t("add_selected_server_to_favorites")
              }
              icon={favorited ? images.icons.favRemove : images.icons.favAdd}
              iconSize={sc(20)}
              iconColor="#FFFFFF"
              buttonColor={favorited ? serverAccents.remove : theme.primary}
              onPress={toggleFavorite}
            />
          </>
        )}
        {listType === "recentlyjoined" && (
          <ActionIcon
            title={t("clear_recently_joined_list")}
            icon={images.icons.clean}
            iconSize={sc(20)}
            iconColor={theme.textSecondary}
            onPress={handleClearRecentlyJoined}
          />
        )}
        <ActionIcon
          svg
          title={t("add_server")}
          icon={images.icons.add}
          iconSize={sc(18)}
          iconColor={serverAccents.addInk}
          buttonColor={accents.add}
          onPress={handleAddServer}
        />
        <ActionIcon
          svg
          title={
            sideLists
              ? t("hide_player_and_rule_list")
              : t("show_player_and_rule_list")
          }
          icon={
            sideLists ? images.icons.closeSideLists : images.icons.openSideLists
          }
          iconSize={sc(18)}
          iconColor={theme.textSecondary}
          onPress={handleSideListsToggle}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  searchContainer: {
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: defaultSize.gap,
  },
  control: {
    height: defaultSize.control,
    width: defaultSize.control,
    borderRadius: defaultSize.radius,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
  },
  primaryAction: {
    width: "auto",
    paddingHorizontal: 10,
    gap: 5,
    maxWidth: 115,
    minWidth: 54,
    flexShrink: 1,
  },
  actionLabel: { flexShrink: 1, minWidth: 0, fontSize: 13 },
  badge: {
    position: "absolute",
    top: 3,
    right: 3,
    borderRadius: 4,
    height: 7,
    width: 7,
  },
  inputContainer: {
    height: defaultSize.control,
    flex: 1,
    minWidth: 0,
    paddingLeft: 10,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: defaultSize.radius,
  },
  searchIconContainer: {
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  textInput: {
    height: "100%",
    backgroundColor: "transparent",
    flex: 1,
    minWidth: 0,
    fontFamily: "Proxima Nova Regular",
    fontSize: 14,
    paddingHorizontal: 6,
  },
  clearButton: {
    height: "100%",
    aspectRatio: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  actionButtonsContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: defaultSize.inspectorWidth,
    gap: 6,
    justifyContent: "flex-end",
  },
});

export default SearchBar;
