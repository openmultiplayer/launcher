import { useCallback, useEffect, useMemo, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import {
  useGenericPersistentState,
  useGenericTempState,
} from "../../states/genericStates";
import { useTheme } from "../../states/theme";
import Text from "../../components/Text";
import FiltersModal from "../FilterModal";
import LegacyBrowser from "../Legacy";
import BottomBar from "./BottomBar";
import ServerInfo from "./ServerInfo";
import BrowserList from "./ServerList/BrowserList";
import SearchBar from "./ServerList/SearchBar";
import { useBrowser } from "./useBrowser";
import { ListType } from "../../utils/types";
import { useListKeyboardNavigation } from "../../hooks/useListKeyboardNavigation";
import { useModalPresence } from "../../hooks/useModalPresence";
import { summarizeServers } from "../../utils/serverDisplay";

export default function MainView() {
  const { t, i18n } = useTranslation();
  const browser = useBrowser();
  const { filterMenu, listType } = useGenericTempState();
  const { mounted: filterMounted, closing: filterClosing } =
    useModalPresence(filterMenu);
  const scrollAnchor = useRef<{ listType: ListType; endpoint: string }>();
  const filterLanguageScrollTop = useRef(0);
  const rememberFilterLanguageScroll = useCallback((offset: number) => {
    filterLanguageScrollTop.current = offset;
  }, []);
  useListKeyboardNavigation(browser);
  const list = (
    <BrowserList key={listType} {...browser} scrollAnchor={scrollAnchor} />
  );
  const { sideLists } = useGenericPersistentState();
  const { isLegacy, theme } = useTheme();
  const summary = useMemo(
    () => summarizeServers(browser.rows, i18n.resolvedLanguage ?? "en"),
    [browser.rows, i18n.resolvedLanguage]
  );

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
    <View style={[styles.body, filterMounted && styles.filterMenuOpen]}>
      <SearchBar />
      <View style={styles.serverSection}>
        {list}
        {sideLists && <ServerInfo />}
      </View>
      <BottomBar />
      <View style={styles.status}>
        <Text
          role="status"
          color={theme.textSecondary}
          style={styles.statusText}
        >
          {t("legacy_totals", summary)}
        </Text>
      </View>
      {filterMounted && (
        <FiltersModal
          closing={filterClosing}
          initialLanguageScrollOffset={filterLanguageScrollTop.current}
          onLanguageScrollOffsetChange={rememberFilterLanguageScroll}
        />
      )}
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
  status: {
    minHeight: 22,
    justifyContent: "center",
  },
  statusText: { fontSize: 12 },
});
