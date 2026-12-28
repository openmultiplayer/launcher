import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import {
  useGenericPersistentState,
  useGenericTempState,
} from "../../states/genericStates";
import { useTheme } from "../../states/theme";
import FiltersModal from "../FilterModal";
import LegacyBrowser from "../Legacy";
import BottomBar from "./BottomBar";
import ServerInfo from "./ServerInfo";
import BrowserList from "./ServerList/BrowserList";
import SearchBar from "./ServerList/SearchBar";
import { useBrowser } from "./useBrowser";
import { ListType } from "../../utils/types";
import { useListKeyboardNavigation } from "../../hooks/useListKeyboardNavigation";

export default function MainView() {
  const browser = useBrowser();
  const { filterMenu, listType } = useGenericTempState();
  const scrollAnchor = useRef<{ listType: ListType; endpoint: string }>();
  useListKeyboardNavigation(browser);
  const list = (
    <BrowserList key={listType} {...browser} scrollAnchor={scrollAnchor} />
  );
  const { sideLists } = useGenericPersistentState();
  const isLegacy = useTheme((state) => state.isLegacy);

  // The launcher remounts this view when its language changes.
  useEffect(() => {
    useGenericTempState.getState().setSearchData("query", "");
  }, []);

  useEffect(() => {
    if (scrollAnchor.current?.listType !== listType) {
      scrollAnchor.current = undefined;
    }
  }, [listType]);

  if (isLegacy) return <LegacyBrowser browser={browser}>{list}</LegacyBrowser>;

  return (
    <View style={[styles.body, filterMenu && styles.filterMenuOpen]}>
      <SearchBar />
      <View style={styles.serverSection}>
        {list}
        {sideLists && <ServerInfo />}
      </View>
      <BottomBar />
      {filterMenu && <FiltersModal />}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, width: "100%" },
  filterMenuOpen: { zIndex: 55 },
  serverSection: {
    flex: 1,
    minHeight: 0,
    width: "100%",
    flexDirection: "row",
    gap: 12,
  },
});
