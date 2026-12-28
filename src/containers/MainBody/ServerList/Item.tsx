import { t } from "i18next";
import { memo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Icon from "../../../components/Icon";
import Text from "../../../components/Text";
import WebPressable from "../../../components/WebPressable";
import { images } from "../../../constants/images";
import { useDraggableItem } from "../../../hooks/draggable";
import { useContextMenu } from "../../../states/contextMenu";
import { useJoinServerPrompt } from "../../../states/joinServerPrompt";
import { useTheme } from "../../../states/theme";
import { legacyIcons } from "../../Legacy/icons";
import { LegacyIcon, LegacyText, LegacyTooltip } from "../../Legacy/Controls";
import {
  LegacyView,
  legacyColor as color,
  webStyle,
} from "../../Legacy/styles";
import {
  LEGACY_ROW_HEIGHT,
  legacyGridCell,
  legacyGridRow,
} from "../../Legacy/gridStyles";
import { PING_TIMEOUT_VALUE } from "../../../utils/query";
import {
  defaultAppearance,
  defaultSize,
  serverAccents,
} from "../../../constants/defaultAppearance";
import { tableStyles } from "./defaultTableStyles";
import { getServerEndpoint, Server } from "../../../utils/types";
import { useServerInfoSelection } from "../../../states/serverInfoSelection";
import { useServers } from "../../../states/servers";
import {
  MISSING_SERVER_VALUE,
  formatServerPing,
  formatServerValue,
} from "../../../utils/serverDisplay";

interface IProps {
  server: Server;
  index: number;
  onSelect?: (server: Server, delayQuery?: boolean) => void;
  tabbable?: boolean;
  isDraggable?: boolean;
  isBeingDragged?: boolean;
}

const ServerItem = memo((props: IProps) => {
  const {
    server,
    index,
    tabbable = false,
    isDraggable = false,
    isBeingDragged = false,
  } = props;
  const { theme, themeType, isLegacy } = useTheme();
  const lastPressTime = useRef(0);
  const [hovered, setHovered] = useState(false);
  const { showPrompt, setServer } = useJoinServerPrompt();
  const { show: showContextMenu } = useContextMenu();
  const endpoint = getServerEndpoint(server);
  const selected = useServers((state) =>
    state.selected ? getServerEndpoint(state.selected) === endpoint : false
  );

  const { attributes, listeners, setNodeRef, isDragging, style } =
    useDraggableItem(`${server.ip}:${server.port}`, isDraggable);

  const onDoublePress = () => {
    setServer(server);
    showPrompt(true);
  };

  const onPress = () => {
    if (isDragging) return;

    const delta = Date.now() - lastPressTime.current;

    if (delta < 500) {
      lastPressTime.current = 0;
      onDoublePress();
    } else {
      lastPressTime.current = Date.now();
      props.onSelect?.(server);
    }
  };

  const handleFocus = () => {
    useServerInfoSelection.getState().setActivePane("servers");
    if (!selected) props.onSelect?.(server, true);
  };

  const ui = defaultAppearance[themeType];
  const unlocked = !server.hasPassword && server.ping < PING_TIMEOUT_VALUE;
  const statusTitle = t(
    server.hasPassword ? "locked" : unlocked ? "unlocked" : "offline"
  );
  const ping = formatServerPing(server.ping);
  const mode = formatServerValue(server.gameMode);
  const language = formatServerValue(server.language);

  if (isLegacy) {
    const hostname = server.hostname || `${server.ip}:${server.port}`;
    const cellStyle = [
      legacyGridCell,
      selected && legacyItemStyles.selectedBorder,
    ];
    const labelStyle = selected && legacyItemStyles.selectedText;
    const valueCell = (
      value: string | number,
      title?: string,
      last = false
    ) => (
      <LegacyView
        role="gridcell"
        style={[...cellStyle, last && legacyItemStyles.lastCell]}
      >
        <LegacyTooltip title={title}>
          <LegacyText
            numberOfLines={1}
            style={[legacyItemStyles.value, labelStyle]}
          >
            {value}
          </LegacyText>
        </LegacyTooltip>
      </LegacyView>
    );

    return (
      <LegacyView
        ref={setNodeRef}
        {...(isDraggable ? attributes : {})}
        {...(isDraggable ? listeners : {})}
        role="row"
        aria-selected={selected}
        tabIndex={tabbable ? 0 : -1}
        dataSet={{
          legacyServerRow: "",
          legacySelected: String(selected),
          rowIndex: String(index),
          dragging: String(isDragging || isBeingDragged),
        }}
        onFocus={handleFocus}
        style={[
          legacyGridRow,
          webStyle(style ?? {}),
          {
            height: LEGACY_ROW_HEIGHT,
            backgroundColor: selected
              ? color.selection
              : hovered
                ? color.hover
                : index % 2
                  ? color.stripe
                  : color.field,
            opacity: isDragging ? 0.7 : 1,
            zIndex: isDragging ? 1 : undefined,
          },
        ]}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={onPress}
        onContextMenu={(event) => {
          event.preventDefault();
          showContextMenu({ x: event.clientX, y: event.clientY }, server);
        }}
      >
        <LegacyView
          role="gridcell"
          aria-label={statusTitle}
          style={[...cellStyle, legacyItemStyles.lock]}
        >
          <LegacyTooltip title={statusTitle}>
            <LegacyIcon
              src={
                server.hasPassword ? legacyIcons.locked : legacyIcons.unlocked
              }
              size={16}
            />
          </LegacyTooltip>
        </LegacyView>
        <LegacyView
          role="gridcell"
          style={[...cellStyle, legacyItemStyles.name]}
        >
          {server.usingOmp && <LegacyIcon src={images.icons.omp} size={12} />}
          <LegacyTooltip title={hostname}>
            <LegacyText
              numberOfLines={1}
              style={[legacyItemStyles.hostname, labelStyle]}
            >
              {hostname}
            </LegacyText>
          </LegacyTooltip>
        </LegacyView>
        {valueCell(`${server.playerCount}/${server.maxPlayers}`)}
        {valueCell(ping)}
        {valueCell(mode, mode === MISSING_SERVER_VALUE ? undefined : mode)}
        {valueCell(
          language,
          language === MISSING_SERVER_VALUE ? undefined : language,
          true
        )}
      </LegacyView>
    );
  }

  const accents = serverAccents[themeType];
  const metadataColor = selected
    ? accents.selectedMetadata
    : theme.textSecondary;
  const statusIcon = (
    <Icon
      svg
      title={statusTitle}
      image={server.hasPassword ? images.icons.locked : images.icons.unlocked}
      size={15}
      color={
        unlocked
          ? accents.unlocked
          : server.hasPassword
            ? ui.warning
            : metadataColor
      }
    />
  );

  return (
    <div
      ref={setNodeRef}
      data-row-index={index}
      data-dragging={isDragging || isBeingDragged ? "true" : "false"}
      style={{
        ...style,
        opacity: isDragging || isBeingDragged ? 0.7 : 1,
        zIndex: isDragging ? 1000 : 1,
      }}
      {...(isDraggable ? listeners : {})}
      {...(isDraggable ? attributes : {})}
      tabIndex={isDraggable ? (tabbable ? 0 : -1) : undefined}
      onFocus={handleFocus}
    >
      <WebPressable
        key={"server-item-" + index}
        id={`server-row-${index}`}
        aria-selected={selected}
        tabIndex={isDraggable ? -1 : tabbable ? 0 : -1}
        style={({ hovered }: { hovered?: boolean; pressed: boolean }) => [
          tableStyles.row,
          styles.serverRow,
          webStyle({
            cursor: isDragging ? "grabbing" : "default",
            outlineStyle: "none",
          }),
          {
            backgroundColor: selected
              ? accents.selectedRow
              : hovered
                ? ui.hover
                : index % 2
                  ? ui.stripe
                  : "transparent",
            borderStartColor: selected ? ui.accent : "transparent",
          },
        ]}
        onPress={onPress}
        // @ts-ignore React Native Web forwards context-menu events.
        onContextMenu={(event) => {
          event.preventDefault();
          showContextMenu({ x: event.clientX, y: event.clientY }, server);
          return event;
        }}
      >
        <View style={tableStyles.status}>
          {unlocked ? (
            <View
              style={[
                styles.unlockedBadge,
                { backgroundColor: accents.unlockedTint },
              ]}
            >
              {statusIcon}
            </View>
          ) : (
            statusIcon
          )}
        </View>
        <View style={tableStyles.name}>
          {server.usingOmp && (
            <Icon
              title={t("openmp_server")}
              image={images.icons.omp}
              size={17}
            />
          )}
          <Text
            semibold={selected}
            style={styles.name}
            color={theme.textPrimary}
          >
            {server.hostname}
          </Text>
        </View>
        <View style={tableStyles.ping}>
          <Text style={tableStyles.number} color={metadataColor}>
            {ping}
          </Text>
        </View>
        <View style={tableStyles.mode}>
          <Text style={styles.name} color={metadataColor}>
            {mode}
          </Text>
        </View>
        <View style={tableStyles.players}>
          <Text color={theme.textPrimary} style={tableStyles.number}>
            {server.playerCount}
            <Text color={metadataColor} style={tableStyles.number}>
              /{server.maxPlayers}
            </Text>
          </Text>
        </View>
      </WebPressable>
    </div>
  );
});

const styles = StyleSheet.create({
  serverRow: {
    height: 30,
    borderRadius: defaultSize.radius,
    borderStartWidth: 2,
  },
  unlockedBadge: {
    width: 23,
    height: 23,
    borderRadius: defaultSize.radius,
    alignItems: "center",
    justifyContent: "center",
  },
  name: { minWidth: 0, flexShrink: 1, fontSize: 14 },
});

export default ServerItem;

const legacyItemStyles = StyleSheet.create({
  name: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 5,
  },
  hostname: { flexShrink: 1, minWidth: 0, textAlign: "left" },
  lock: { alignItems: "center" },
  lastCell: { borderEndWidth: 0 },
  selectedBorder: { borderEndColor: "#ffffff24" },
  selectedText: { color: "white" },
  value: { textAlign: "left" },
});
