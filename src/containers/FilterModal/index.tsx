import { t } from "i18next";
import { useLayoutEffect, useRef } from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ViewStyle,
} from "react-native";
import CheckBox from "../../components/CheckBox";
import HoverPressable from "../../components/HoverPressable";
import ModalBackdrop from "../../components/ModalBackdrop";
import { defaultDialogStyles } from "../../components/defaultDialogStyles";
import Text from "../../components/Text";
import { defaultAppearance } from "../../constants/defaultAppearance";
import { useDialogFocus } from "../../hooks/useDialogFocus";
import { useGenericTempState } from "../../states/genericStates";
import { useTheme } from "../../states/theme";
import { languageFilters } from "../../utils/helpers";
import { sc } from "../../utils/sizeScaler";
import { LegacyView } from "../Legacy/styles";

interface FiltersModalProps {
  closing?: boolean;
  initialLanguageScrollOffset?: number;
  onLanguageScrollOffsetChange?: (offset: number) => void;
}

const FiltersModal = ({
  closing,
  initialLanguageScrollOffset = 0,
  onLanguageScrollOffsetChange,
}: FiltersModalProps) => {
  const { theme, themeType } = useTheme();
  const ui = defaultAppearance[themeType];
  const { showFilterMenu, searchData, setSearchData, clearFilters } =
    useGenericTempState();
  const dialogFocus = useDialogFocus(() => showFilterMenu(false));
  const { ompOnly, nonEmpty, unpassworded, notFull, languages } = searchData;
  const languageScrollRef = useRef<ScrollView>(null);
  const savedScrollOffset = useRef(initialLanguageScrollOffset);

  useLayoutEffect(() => {
    if (savedScrollOffset.current <= 0) return;
    languageScrollRef.current?.scrollTo({
      y: savedScrollOffset.current,
      animated: false,
    });
  }, []);

  const rememberLanguageScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    onLanguageScrollOffsetChange?.(event.nativeEvent.contentOffset.y);
  };

  return (
    <LegacyView
      dataSet={{ modalState: closing ? "closed" : "open" }}
      style={styles.overlay}
    >
      <ModalBackdrop />
      <LegacyView
        style={styles.backdrop}
        tabIndex={-1}
        aria-hidden
        onClick={() => showFilterMenu(false)}
      />
      <LegacyView
        {...dialogFocus}
        role="dialog"
        aria-modal={true}
        aria-label={t("filters")}
        tabIndex={-1}
        dataSet={{ modalPanel: "menu" }}
        style={[
          defaultDialogStyles.panel,
          styles.modal,
          { backgroundColor: ui.dialogSurface },
        ]}
      >
        <View>
          <Text semibold size={2} color={theme.textPrimary}>
            {t("filters")}:
          </Text>
          <HoverPressable
            style={styles.filterOption}
            onPress={() => setSearchData("ompOnly", !ompOnly)}
          >
            <CheckBox value={ompOnly} style={styles.checkbox} />
            <Text size={2} color={theme.textPrimary}>
              {t("filter_only_omp_servers")}
            </Text>
          </HoverPressable>
          <HoverPressable
            style={styles.filterOptionSecondary}
            onPress={() => setSearchData("nonEmpty", !nonEmpty)}
          >
            <CheckBox value={nonEmpty} style={styles.checkbox} />
            <Text size={2} color={theme.textPrimary}>
              {t("filter_non_empty_servers")}
            </Text>
          </HoverPressable>
          <HoverPressable
            style={styles.filterOptionSecondary}
            onPress={() => setSearchData("unpassworded", !unpassworded)}
          >
            <CheckBox value={unpassworded} style={styles.checkbox} />
            <Text size={2} color={theme.textPrimary}>
              {t("filter_unpassworded_servers")}
            </Text>
          </HoverPressable>
        </View>
        <HoverPressable
          style={styles.filterOptionSecondary}
          onPress={() => setSearchData("notFull", !notFull)}
        >
          <CheckBox value={notFull} style={styles.checkbox} />
          <Text size={2} color={theme.textPrimary}>
            {t("filter_not_full_servers")}
          </Text>
        </HoverPressable>
        <HoverPressable
          style={styles.filterOptionSecondary}
          onPress={clearFilters}
        >
          <Text size={2} color={theme.textPrimary}>
            {t("clear_server_filters")}
          </Text>
        </HoverPressable>
        <View style={styles.languageSection}>
          <Text semibold size={2} color={theme.textPrimary}>
            {t("settings_lang_tab_title")}:
          </Text>
          <View
            style={[styles.languageList, { backgroundColor: ui.inputFill }]}
          >
            <ScrollView
              ref={languageScrollRef}
              id={themeType === "dark" ? "scroll" : "scroll-light"}
              onScroll={rememberLanguageScroll}
              scrollEventThrottle={16}
            >
              {languageFilters.map((lang, index) => {
                const selected = languages.includes(lang.name);
                return (
                  <HoverPressable
                    key={"language-selector-" + lang.name}
                    style={[
                      styles.languageOption,
                      {
                        marginTop: index === 0 ? 0 : sc(7),
                        marginBottom:
                          index === languageFilters.length - 1 ? 8 : 0,
                      },
                    ]}
                    onPress={() => {
                      const updatedLanguages = selected
                        ? languages.filter((l) => l !== lang.name)
                        : [...languages, lang.name];

                      setSearchData("languages", updatedLanguages);
                    }}
                  >
                    <CheckBox
                      value={selected}
                      style={styles.languageCheckbox}
                    />
                    <Text color={theme.textPrimary} size={2}>
                      {lang.name}
                    </Text>
                  </HoverPressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </LegacyView>
    </LegacyView>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    height: "100%",
    width: "100%",
  },
  backdrop: {
    position: "fixed" as ViewStyle["position"],
    top: 0,
    left: 0,
    height: "100%",
    width: "100%",
    // @ts-ignore
    cursor: "default",
  },
  modal: {
    position: "absolute",
    flexDirection: "column",
    top: sc(46),
    left: 0,
    width: sc(250),
    height: sc(400),
    padding: sc(10),
    paddingBottom: sc(11),
  },
  filterOption: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: sc(10),
    marginHorizontal: sc(-5),
    paddingHorizontal: sc(5),
    paddingVertical: sc(2),
    borderRadius: sc(4),
  },
  filterOptionSecondary: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: sc(6),
    marginHorizontal: sc(-5),
    paddingHorizontal: sc(5),
    paddingVertical: sc(2),
    borderRadius: sc(4),
  },
  checkbox: {
    marginRight: sc(8),
  },
  languageSection: {
    flex: 1,
    width: "100%",
    marginTop: sc(10),
  },
  languageList: {
    paddingVertical: sc(4),
    paddingHorizontal: sc(6),
    borderRadius: sc(5),
    overflow: "hidden",
    marginTop: sc(6),
    flex: 1,
  },
  languageOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: sc(4),
    paddingVertical: sc(2),
    borderRadius: sc(4),
  },
  languageCheckbox: {
    marginRight: sc(10),
  },
});

export default FiltersModal;
