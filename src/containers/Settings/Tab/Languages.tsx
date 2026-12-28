import { useLayoutEffect } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import HoverPressable from "../../../components/HoverPressable";
import RadioButton from "../../../components/RadioButton";
import Text from "../../../components/Text";
import { getLanguages } from "../../../locales";
import {
  defaultAppearance,
  defaultSize,
} from "../../../constants/defaultAppearance";
import { useGenericPersistentState } from "../../../states/genericStates";
import { useSettingsModal } from "../../../states/settingsModal";
import { useTheme } from "../../../states/theme";
import { sc } from "../../../utils/sizeScaler";

const Appearance = () => {
  const { language, setLanguage } = useGenericPersistentState();
  const { theme, themeType, isLegacy } = useTheme();
  const { hide: hideSettings } = useSettingsModal();
  const languages = Object.entries(getLanguages());
  const ui = defaultAppearance[themeType];

  useLayoutEffect(() => {
    document
      .getElementById(`settings-language-${language}`)
      ?.scrollIntoView({ block: "center" });
  }, [language]);

  return (
    <View style={isLegacy ? styles.legacyContent : styles.content}>
      <View
        style={{
          height: isLegacy ? undefined : 224,
          maxHeight: isLegacy ? 220 : undefined,
          width: "100%",
          borderRadius: isLegacy ? sc(10) : defaultSize.radius,
          marginTop: isLegacy ? sc(10) : 0,
          padding: isLegacy ? sc(16) : 6,
          backgroundColor: isLegacy ? theme.itemBackgroundColor : ui.inputFill,
        }}
      >
        <ScrollView id={themeType === "dark" ? "scroll" : "scroll-light"}>
          {languages.map(([_, lang], index) => {
            const selected = language === lang.type;
            return (
              <HoverPressable
                key={"language-selector-" + lang.type}
                id={`settings-language-${lang.type}`}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginTop: isLegacy && index > 0 ? sc(7) : 0,
                  marginBottom:
                    isLegacy && index === languages.length - 1 ? 8 : 0,
                  ...(isLegacy
                    ? {}
                    : {
                        minHeight: 30,
                        paddingHorizontal: 8,
                        borderRadius: defaultSize.radius,
                        backgroundColor: selected ? ui.selected : undefined,
                      }),
                }}
                hoverStyle={selected && !isLegacy ? {} : undefined}
                onPress={() => {
                  setLanguage(lang.type);
                  hideSettings();
                }}
              >
                <RadioButton
                  value={selected}
                  color={
                    isLegacy
                      ? undefined
                      : selected
                        ? ui.accent
                        : theme.textSecondary
                  }
                  style={{ marginRight: sc(10) }}
                />
                <Text
                  semibold={!isLegacy && selected}
                  color={theme.textPrimary}
                  size={2}
                >
                  {lang.label}
                </Text>
              </HoverPressable>
            );
          })}
        </ScrollView>
      </View>
      {isLegacy && <View style={styles.legacySpacer} />}
    </View>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16 },
  legacyContent: {
    paddingHorizontal: 12,
    overflow: "hidden",
    paddingTop: sc(6),
    paddingBottom: sc(12),
    flex: 1,
  },
  legacySpacer: { marginTop: 7 },
});

export default Appearance;
