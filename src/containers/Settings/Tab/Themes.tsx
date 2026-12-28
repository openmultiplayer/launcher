import { Image, ScrollView, StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useTheme } from "../../../states/theme";
import { defaultAppearance } from "../../../constants/defaultAppearance";
import { webStyle } from "../../Legacy/styles";
import "./themes.css";

const layouts = [
  { id: "default", label: "theme_default" },
  { id: "samp-legacy", label: "theme_samp_legacy" },
] as const;
const modes = ["system", "light", "dark"] as const;

export default function Themes() {
  const { t } = useTranslation();
  const {
    layout,
    setLayout,
    themeType,
    themePreference,
    setTheme,
    theme,
    isLegacy,
  } = useTheme();
  const ui = defaultAppearance[themeType];
  const accent = isLegacy ? theme.primary : ui.accent;
  const labelFont = isLegacy ? pickerText : defaultPickerText;
  const radioStyle = {
    accentColor: accent,
    color: theme.textPrimary,
    margin: "0 5px 0 0",
    verticalAlign: "middle",
  };
  return (
    <ScrollView
      style={isLegacy ? styles.picker : styles.defaultPicker}
      contentContainerStyle={[styles.content, isLegacy && styles.legacyContent]}
    >
      <View
        style={styles.layouts}
        role="radiogroup"
        accessibilityLabel={t("theme_layout")}
      >
        {layouts.map(({ id, label }) => {
          const selected = layout === id;
          return (
            <label
              key={id}
              className="theme-choice"
              style={{
                ...choiceStyle,
                ...labelFont,
                borderRadius: isLegacy ? 3 : 6,
                color: theme.textPrimary,
                border: isLegacy
                  ? `2px solid ${selected ? accent : theme.itemBackgroundColor}`
                  : 0,
                backgroundColor: isLegacy
                  ? theme.itemBackgroundColor
                  : selected
                    ? ui.selected
                    : ui.inputFill,
              }}
            >
              <Image
                source={{ uri: `themes/${id}-${themeType}.webp` }}
                style={styles.preview}
                resizeMode="cover"
              />
              <span>
                <input
                  type="radio"
                  name="launcher-layout"
                  value={id}
                  checked={selected}
                  style={radioStyle}
                  data-initial-focus={selected ? "" : undefined}
                  onChange={() => {
                    setLayout(id);
                    requestAnimationFrame(() =>
                      document
                        .querySelector<HTMLInputElement>(
                          'input[name="launcher-layout"]:checked'
                        )
                        ?.focus()
                    );
                  }}
                />
                {t(label)}
              </span>
            </label>
          );
        })}
      </View>
      <View
        style={[
          styles.modes,
          !isLegacy && styles.modeGroup,
          !isLegacy && { backgroundColor: ui.inputFill },
        ]}
        role="radiogroup"
        accessibilityLabel={t("theme_color_mode")}
      >
        {modes.map((mode) => (
          <label
            key={mode}
            style={{
              ...labelFont,
              ...(!isLegacy && {
                ...modeOption,
                backgroundColor:
                  themePreference === mode ? ui.selected : undefined,
              }),
              color:
                !isLegacy && themePreference === mode
                  ? ui.accent
                  : theme.textPrimary,
            }}
          >
            <input
              type="radio"
              name="launcher-color-mode"
              value={mode}
              checked={themePreference === mode}
              style={radioStyle}
              onChange={() => setTheme(mode)}
            />
            {t(`theme_${mode}`)}
          </label>
        ))}
      </View>
    </ScrollView>
  );
}

const pickerText = {
  font: '600 13px "Segoe UI", sans-serif',
};
const defaultPickerText = {
  font: '13px "Proxima Nova Semibold", sans-serif',
};

const choiceStyle = {
  display: "grid",
  alignContent: "start",
  gap: 5,
  padding: 5,
  cursor: "pointer",
};

const modeOption = {
  display: "inline-flex",
  alignItems: "center",
  padding: "5px 9px",
  borderRadius: 5,
  cursor: "pointer",
};

const styles = StyleSheet.create({
  picker: { flex: 1, minHeight: 0 },
  defaultPicker: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  content: { paddingTop: 14, paddingBottom: 12, paddingHorizontal: 16 },
  legacyContent: { paddingTop: 8, paddingHorizontal: 0, paddingBottom: 0 },
  layouts: webStyle({
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 10,
  }),
  preview: {
    width: "100%",
    aspectRatio: 10 / 7,
    backgroundColor: "#81729135",
    borderRadius: 3,
  },
  modes: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
    marginTop: 6,
  },
  modeGroup: {
    alignSelf: "center",
    padding: 3,
    gap: 3,
    borderRadius: 6,
    marginTop: 10,
  },
});
