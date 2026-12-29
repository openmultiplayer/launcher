import { memo, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next"; // ✅ use this instead
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Icon from "../components/Icon";
import TabBar from "../components/TabBar";
import { images } from "../constants/images";
import { defaultAppearance, defaultSize } from "../constants/defaultAppearance";
import { useRecentNicknames } from "../hooks/useRecentNicknames";
import { useGenericTempState } from "../states/genericStates";
import { useSettings } from "../states/settings";
import { useTheme } from "../states/theme";
import { sc } from "../utils/sizeScaler";
import { ListType } from "../utils/types";

const NavBar = memo(() => {
  const { t, i18n } = useTranslation();
  const { theme, themeType } = useTheme();
  const ui = defaultAppearance[themeType];
  const { nickName, setNickName, recentNicknames } = useSettings();
  const { setListType, listType } = useGenericTempState();

  const { dropdownOpen, openDropdown, closeDropdown, selectNickname } =
    useRecentNicknames(setNickName);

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

  const dynamicStyles = useMemo(
    () => ({
      nicknameIcon: [
        styles.nicknameIconContainer,
        { backgroundColor: "transparent" },
      ],
      nicknameInput: {
        fontFamily: "Proxima Nova Regular",
        backgroundColor: "transparent",
        color: theme.textPrimary,
        fontSize: 14,
        width: 140,
        height: defaultSize.control - 2,
        paddingRight: 8,
      },
    }),
    [theme]
  );

  const handleTabChange = useCallback(
    (type: string) => setListType(type as ListType),
    [setListType]
  );

  const handleNicknameChange = useCallback(
    (text: string) => setNickName(text),
    [setNickName]
  );

  return (
    <View style={styles.container}>
      <TabBar onChange={handleTabChange} list={tabList} selected={listType} />
      <View style={styles.inputs}>
        <View
          id="default-nickname-field"
          style={[styles.nicknameContainer, { backgroundColor: ui.inputFill }]}
        >
          <View style={dynamicStyles.nicknameIcon}>
            <Icon
              title={t("nickname")}
              image={images.icons.nickname}
              size={sc(16)}
              color={theme.textSecondary}
            />
          </View>
          <View style={styles.nicknameInputWrapper}>
            <TextInput
              value={nickName}
              onChangeText={handleNicknameChange}
              onFocus={openDropdown}
              onBlur={closeDropdown}
              placeholder={`${t("nickname")}...`}
              placeholderTextColor={theme.textSecondary}
              style={dynamicStyles.nicknameInput}
            />
            {dropdownOpen && recentNicknames.length > 0 && (
              <View
                style={[
                  styles.dropdown,
                  {
                    backgroundColor: theme.itemBackgroundColor,
                    borderColor: ui.edge,
                  },
                ]}
              >
                {recentNicknames.map((name) => (
                  <Pressable
                    key={name}
                    onPress={() => selectNickname(name)}
                    style={styles.dropdownItem}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.dropdownItemText,
                        { color: theme.textPrimary },
                      ]}
                    >
                      {name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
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
  nicknameInputWrapper: {
    position: "relative",
  },
  dropdown: {
    position: "absolute",
    top: defaultSize.control + 3,
    left: 0,
    width: 140,
    borderRadius: sc(5),
    borderWidth: 1,
    overflow: "hidden",
    zIndex: 100,
  },
  dropdownItem: {
    paddingHorizontal: sc(8),
    paddingVertical: sc(7),
  },
  dropdownItemText: {
    fontFamily: "Proxima Nova Regular",
    fontSize: sc(15),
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
