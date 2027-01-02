import { t } from "i18next";
import { StyleSheet, View } from "react-native";
import Icon from "../../../components/Icon";
import HoverPressable from "../../../components/HoverPressable";
import Text from "../../../components/Text";
import { images } from "../../../constants/images";
import { useGenericTempState } from "../../../states/genericStates";
import { useTheme } from "../../../states/theme";
import { defaultAppearance } from "../../../constants/defaultAppearance";
import { tableStyles } from "./defaultTableStyles";

const ListHeader = ({ scrollbarWidth }: { scrollbarWidth: number }) => {
  const { theme, themeType } = useTheme();
  const ui = defaultAppearance[themeType];
  const { searchData, setSearchData } = useGenericTempState();
  return (
    <View
      style={[
        tableStyles.row,
        styles.header,
        {
          borderBottomColor: ui.edge,
          paddingRight: tableStyles.row.paddingRight + scrollbarWidth,
        },
      ]}
    >
      <View style={tableStyles.status}>
        <Icon
          svg
          image={images.icons.locked}
          size={15}
          color={theme.textSecondary}
        />
      </View>
      <View style={tableStyles.name}>
        <HoverPressable
          style={[styles.sort, styles.nameSort]}
          hoverStyle={{}}
          onPress={() => {
            setSearchData("sortPlayer", "none");
            setSearchData("sortPing", "none");
            setSearchData("sortMode", "none");
            if (searchData.sortName === "none") {
              setSearchData("sortName", "descending");
            } else if (searchData.sortName === "descending") {
              setSearchData("sortName", "ascending");
            } else {
              setSearchData("sortName", "none");
            }
          }}
        >
          {searchData.sortName !== "none" && (
            <Text
              bold
              size={4}
              color={ui.accent}
              style={{ marginRight: 2, top: -1 }}
            >
              {searchData.sortName === "descending" ? "↑" : "↓"}
            </Text>
          )}
          <Text semibold style={{ fontSize: 13 }} color={theme.textSecondary}>
            {t("name")}
          </Text>
        </HoverPressable>
      </View>
      <HoverPressable
        style={[styles.sort, tableStyles.ping]}
        hoverStyle={{}}
        onPress={() => {
          setSearchData("sortPlayer", "none");
          setSearchData("sortName", "none");
          setSearchData("sortMode", "none");
          if (searchData.sortPing === "none") {
            setSearchData("sortPing", "descending");
          } else if (searchData.sortPing === "descending") {
            setSearchData("sortPing", "ascending");
          } else {
            setSearchData("sortPing", "none");
          }
        }}
      >
        {searchData.sortPing !== "none" && (
          <Text
            bold
            size={4}
            color={ui.accent}
            style={{ marginRight: 2, top: -1 }}
          >
            {searchData.sortPing === "descending" ? "↑" : "↓"}
          </Text>
        )}
        <Text semibold style={{ fontSize: 13 }} color={theme.textSecondary}>
          {t("ping")}
        </Text>
      </HoverPressable>

      <HoverPressable
        style={[styles.sort, tableStyles.mode]}
        hoverStyle={{}}
        onPress={() => {
          setSearchData("sortPlayer", "none");
          setSearchData("sortPing", "none");
          setSearchData("sortName", "none");
          if (searchData.sortMode === "none") {
            setSearchData("sortMode", "descending");
          } else if (searchData.sortMode === "descending") {
            setSearchData("sortMode", "ascending");
          } else {
            setSearchData("sortMode", "none");
          }
        }}
      >
        {searchData.sortMode !== "none" && (
          <Text
            bold
            size={4}
            color={ui.accent}
            style={{ marginRight: 2, top: -1 }}
          >
            {searchData.sortMode === "descending" ? "↑" : "↓"}
          </Text>
        )}
        <Text semibold style={{ fontSize: 13 }} color={theme.textSecondary}>
          {t("mode")}
        </Text>
      </HoverPressable>
      <HoverPressable
        style={[styles.sort, tableStyles.players]}
        hoverStyle={{}}
        onPress={() => {
          setSearchData("sortPing", "none");
          setSearchData("sortName", "none");
          setSearchData("sortMode", "none");
          if (searchData.sortPlayer === "none") {
            setSearchData("sortPlayer", "descending");
          } else if (searchData.sortPlayer === "descending") {
            setSearchData("sortPlayer", "ascending");
          } else {
            setSearchData("sortPlayer", "none");
          }
        }}
      >
        {searchData.sortPlayer !== "none" && (
          <Text
            bold
            size={4}
            color={ui.accent}
            style={{ marginRight: 2, top: -1 }}
          >
            {searchData.sortPlayer === "descending" ? "↑" : "↓"}
          </Text>
        )}
        <Text semibold style={{ fontSize: 13 }} color={theme.textSecondary}>
          {t("players")}
        </Text>
      </HoverPressable>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    height: 30,
    borderStartWidth: 2,
    borderStartColor: "transparent",
    marginBottom: 4,
    borderBottomWidth: 1,
  },
  sort: {
    height: "100%",
    flexDirection: "row",
    alignItems: "center",
  },
  nameSort: { flex: 1 },
});

export default ListHeader;
