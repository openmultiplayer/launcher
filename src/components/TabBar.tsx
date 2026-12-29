import { memo } from "react";
import {
  StyleProp,
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { defaultAppearance, defaultSize } from "../constants/defaultAppearance";
import { useTheme } from "../states/theme";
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

  return (
    <View style={[styles.listing, style]}>
      {list.map((item) => {
        const active = selected === item.type;
        const ink = active ? ui.accent : theme.textSecondary;
        return (
          <TouchableOpacity
            key={item.type}
            disabled={active}
            accessibilityState={{ selected: active }}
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
          </TouchableOpacity>
        );
      })}
    </View>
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
