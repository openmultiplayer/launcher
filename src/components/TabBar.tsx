import { memo } from "react";
import { StyleProp, StyleSheet, ViewStyle } from "react-native";
import { defaultAppearance, defaultSize } from "../constants/defaultAppearance";
import { LegacyView } from "../containers/Legacy/styles";
import { useTheme } from "../states/theme";
import { handleTabListKeyDown } from "../utils/tabKeyboard";
import HoverPressable from "./HoverPressable";
import Icon from "./Icon";
import Text from "./Text";

interface TabItem {
  icon?: string;
  label: string;
  type: string;
}

interface TabBarProps {
  onChange: (type: string) => void;
  list: TabItem[];
  selected: string;
  style?: StyleProp<ViewStyle>;
}

const TabBar = memo<TabBarProps>(({ onChange, list, selected, style }) => {
  const { theme, themeType } = useTheme();
  const ui = defaultAppearance[themeType];
  const values = list.map((item) => item.type);

  return (
    <LegacyView
      role="tablist"
      style={[styles.listing, style]}
      onKeyDown={(event) =>
        handleTabListKeyDown(event, values, selected, onChange)
      }
    >
      {list.map((item) => {
        const active = selected === item.type;
        const ink = active ? ui.accent : theme.textSecondary;
        return (
          <HoverPressable
            key={item.type}
            role="tab"
            aria-selected={active}
            tabIndex={0}
            hoverStyle={active ? {} : undefined}
            pressedStyle={active ? {} : undefined}
            style={[
              styles.tab,
              {
                backgroundColor: active ? ui.selected : "transparent",
                borderColor: active ? ui.edge : "transparent",
              },
            ]}
            onPress={() => {
              if (!active) onChange(item.type);
            }}
          >
            {item.icon && <Icon svg image={item.icon} size={16} color={ink} />}
            <Text semibold color={ink} style={styles.label}>
              {item.label}
            </Text>
          </HoverPressable>
        );
      })}
    </LegacyView>
  );
});

TabBar.displayName = "TabBar";

const styles = StyleSheet.create({
  listing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minWidth: 0,
    flexShrink: 1,
  },
  tab: {
    height: defaultSize.control,
    borderRadius: defaultSize.radius,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 10,
    flexShrink: 1,
    minWidth: 0,
  },
  label: { fontSize: 14, flexShrink: 1, minWidth: 0 },
});

export default TabBar;
