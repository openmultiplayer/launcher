import { memo, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next"; // ✅ use this instead
import { StyleSheet, View } from "react-native";
import Icon from "../components/Icon";
import NicknameAutocomplete from "../components/NicknameAutocomplete";
import TabBar from "../components/TabBar";
import { images } from "../constants/images";
import { defaultAppearance, defaultSize } from "../constants/defaultAppearance";
import { useGenericTempState } from "../states/genericStates";
import { useSettings } from "../states/settings";
import { useTheme } from "../states/theme";
import { sc } from "../utils/sizeScaler";
import { ListType } from "../utils/types";

const NavBar = memo(() => {
  const { t, i18n } = useTranslation();
  const { theme, themeType } = useTheme();
  const ui = defaultAppearance[themeType];
  const { nickName, setNickName, recentNicknames, removeRecentNickname } =
    useSettings();
  const { setListType, listType } = useGenericTempState();

  const tabList = useMemo(
    () => [
      {
        icon: images.icons.favTab,
        label: t("favorites"),
        type: "favorites" as ListType,
      },
      {
        icon: images.icons.internet,
        label: t("internet"),
        type: "internet" as ListType,
      },
      {
        icon: images.icons.partner,
        label: t("partners"),
        type: "partners" as ListType,
      },
      {
        icon: images.icons.recently,
        label: t("recently_joined"),
        type: "recentlyjoined" as ListType,
      },
    ],
    [t, i18n.language]
  );

  const handleTabChange = useCallback(
    (type: string) => setListType(type as ListType),
    [setListType]
  );

  return (
    <View style={styles.container}>
      <TabBar onChange={handleTabChange} list={tabList} selected={listType} />
      <View style={styles.inputs}>
        <View
          id="default-nickname-field"
          style={[styles.nicknameContainer, { backgroundColor: ui.inputFill }]}
        >
          <View style={styles.nicknameIconContainer}>
            <Icon
              title={t("nickname")}
              image={images.icons.nickname}
              size={sc(16)}
              color={theme.textSecondary}
            />
          </View>
          <NicknameAutocomplete
            inline
            value={nickName}
            onChange={setNickName}
            suggestions={recentNicknames}
            onRemove={removeRecentNickname}
            placeholder={`${t("nickname")}...`}
            ariaLabel={t("nickname")}
            menuWidth={190}
            menuAlign="end"
            style={{ width: 140, height: defaultSize.control - 2 }}
          />
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: defaultSize.control,
    flexDirection: "row",
    zIndex: 50,
  },
  iconsContainer: {
    height: "100%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "space-evenly",
    flexDirection: "row",
  },
  iconContainer: {
    height: "80%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  inputs: {
    height: "100%",
    marginLeft: 8,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  nicknameContainer: {
    height: defaultSize.control,
    borderRadius: defaultSize.radius,
    paddingHorizontal: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  nicknameIconContainer: {
    height: 28,
    width: 32,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: sc(5),
  },
});

NavBar.displayName = "NavBar";

export default NavBar;
