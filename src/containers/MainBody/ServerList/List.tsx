import {
  MutableRefObject,
  ReactNode,
  MouseEvent as ReactMouseEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import BigList from "react-native-big-list";
import { useTranslation } from "react-i18next";
import { useTheme } from "../../../states/theme";
import { useGenericTempState } from "../../../states/genericStates";
import { useServerInfoSelection } from "../../../states/serverInfoSelection";
import { DEFAULT_ROW_HEIGHT } from "./defaultTableStyles";
import { getServerEndpoint, ListType, Server } from "../../../utils/types";
import ListHeader from "./ListHeader";
import { LegacyButton, LegacyIcon, LegacyText } from "../../Legacy/Controls";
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
import { legacyIcons } from "../../Legacy/icons";

interface Props {
  data: Server[];
  renderItem: (item: Server, index: number) => JSX.Element;
  scrollAnchor?: MutableRefObject<
    { listType: ListType; endpoint: string } | undefined
  >;
  containerStyle?: StyleProp<ViewStyle>;
  listRef?: React.RefObject<any>;
}

function handleServerListBlankClick(event: ReactMouseEvent<HTMLDivElement>) {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (
    target.closest(
      '[id^="server-row-"], [data-legacy-server-row], [role="columnheader"]'
    )
  )
    return;
  useServerInfoSelection.getState().setActivePane("servers");
  useServerInfoSelection.getState().clearSideSelection();
}

const sortKeys = ["sortName", "sortPlayer", "sortPing", "sortMode"] as const;
const columnLabels = [
  "legacy_host_name",
  "players",
  "ping",
  "mode",
  "legacy_language",
];

function LegacyHeader({
  resize,
}: {
  resize: (index: number, width?: number) => void;
}) {
  const pointerStart = useRef({ x: 0, width: 0 });
  const [resizeHover, setResizeHover] = useState(-1);
  const { t } = useTranslation();
  const { searchData, setSearchData } = useGenericTempState();
  return (
    <View style={[legacyGridRow, legacyGridStyles.header]} role="row">
      <View
        role="columnheader"
        accessibilityLabel={t("legacy_server_status")}
        style={[legacyGridCell, legacyGridStyles.statusCell]}
      >
        <LegacyIcon src={legacyIcons.status} size={16} />
      </View>
      {columnLabels.map((label, index) => {
        const key = sortKeys[index];
        const storedSort = key ? searchData[key] : "none";
        // The shared browser store uses the inverse names for its sort directions.
        const sort =
          storedSort === "descending"
            ? "ascending"
            : storedSort === "ascending"
              ? "descending"
              : "none";
        return (
          <View
            key={label}
            role="columnheader"
            aria-sort={sort}
            style={legacyGridCell}
          >
            {key ? (
              <LegacyButton
                style={sortButton}
                hoverStyle={{}}
                type="button"
                onClick={() => {
                  sortKeys.forEach((other) => {
                    const next =
                      storedSort === "none"
                        ? "descending"
                        : storedSort === "descending"
                          ? "ascending"
                          : "none";
                    setSearchData(other, other === key ? next : "none");
                  });
                }}
              >
                {t(label)}{" "}
                {sort !== "none" && (
                  <LegacyIcon
                    size={8}
                    src={
                      sort === "descending"
                        ? legacyIcons.sortDown
                        : legacyIcons.sortUp
                    }
                  />
                )}
              </LegacyButton>
            ) : (
              <LegacyText numberOfLines={1}>{t(label)}</LegacyText>
            )}
            {index < columnLabels.length - 1 && (
              <span
                style={{
                  position: "absolute",
                  inset: "0 0 0 auto",
                  width: 5,
                  cursor: "col-resize",
                  touchAction: "none",
                  backgroundColor:
                    resizeHover === index ? color.edge : undefined,
                }}
                onMouseEnter={() => setResizeHover(index)}
                onMouseLeave={() => setResizeHover(-1)}
                role="separator"
                aria-orientation="vertical"
                aria-label={t("legacy_resize_column", { name: t(label) })}
                tabIndex={0}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  pointerStart.current = {
                    x: event.clientX,
                    width: event.currentTarget.parentElement?.offsetWidth ?? 80,
                  };
                }}
                onPointerMove={(event) => {
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                    resize(
                      index,
                      pointerStart.current.width +
                        event.clientX -
                        pointerStart.current.x
                    );
                  }
                }}
                onDoubleClick={() => resize(index)}
                onKeyDown={(event) => {
                  if (!["ArrowLeft", "ArrowRight", "Home"].includes(event.key))
                    return;
                  event.preventDefault();
                  event.stopPropagation();
                  const current =
                    event.currentTarget.parentElement?.offsetWidth ?? 80;
                  resize(
                    index,
                    event.key === "Home"
                      ? undefined
                      : current + (event.key === "ArrowLeft" ? -8 : 8)
                  );
                }}
              />
            )}
          </View>
        );
      })}
    </View>
  );
}

function LegacyGrid({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [widths, setWidths] = useState<Record<number, number | undefined>>({});
  const minWidths = [140, 68, 54, 95, 75];
  const gridStyle = webStyle({
    ...Object.fromEntries(
      Object.entries(widths)
        .filter(([, width]) => width !== undefined)
        .map(([index, width]) => [`--legacy-column-${index}`, `${width}px`])
    ),
    minWidth: minWidths.reduce(
      (total, width, index) => total + (widths[index] ?? width),
      37
    ),
  });

  function resize(index: number, width?: number) {
    setWidths((previous) => ({
      ...previous,
      [index]:
        width === undefined
          ? undefined
          : Math.min(800, Math.max(minWidths[index], width)),
    }));
  }

  return (
    <LegacyView
      id="legacy-grid-scroll"
      style={legacyGridStyles.scroll}
      onClick={handleServerListBlankClick}
    >
      <LegacyView
        id="legacy-grid"
        role="grid"
        style={[legacyGridStyles.grid, gridStyle]}
        aria-label={t("legacy_servers")}
        tabIndex={0}
      >
        <LegacyHeader resize={resize} />
        {children}
      </LegacyView>
    </LegacyView>
  );
}

const List = (props: Props) => {
  const { isLegacy, themeType } = useTheme();
  const ref = useRef<BigList<Server>>(null);
  const [scrollbarWidth, setScrollbarWidth] = useState(0);
  const { data, scrollAnchor } = props;
  const listType = useGenericTempState((state) => state.listType);
  const itemHeight = isLegacy ? LEGACY_ROW_HEIGHT : DEFAULT_ROW_HEIGHT;

  useLayoutEffect(() => {
    if (isLegacy) return;
    const scrollView = ref.current?.getNativeScrollRef();
    if (!(scrollView instanceof HTMLElement)) return;

    const measure = () =>
      setScrollbarWidth(scrollView.offsetWidth - scrollView.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scrollView);
    return () => observer.disconnect();
  }, [isLegacy]);

  useEffect(() => {
    const savedAnchor = scrollAnchor?.current;
    const anchorIndex =
      savedAnchor?.listType === listType
        ? data.findIndex(
            (row) => getServerEndpoint(row) === savedAnchor.endpoint
          )
        : -1;
    if (anchorIndex <= 0) return;
    const frame = requestAnimationFrame(() =>
      ref.current?.scrollToIndex({ index: anchorIndex, animated: false })
    );
    return () => cancelAnimationFrame(frame);
  }, [isLegacy, listType]);

  const list = (
    <BigList
      ref={ref}
      id={themeType === "dark" ? "scroll" : "scroll-light"}
      contentContainerStyle={props.containerStyle}
      data={data}
      renderItem={(info) => props.renderItem(info.item, info.index)}
      headerHeight={0}
      itemHeight={itemHeight}
      batchSizeThreshold={isLegacy ? 0.5 : 1}
      onScroll={(event) => {
        if (!scrollAnchor) return;
        const row =
          data[
            Math.max(
              0,
              Math.floor(event.nativeEvent.contentOffset.y / itemHeight)
            )
          ];
        if (row)
          scrollAnchor.current = { listType, endpoint: getServerEndpoint(row) };
      }}
      renderFooter={null}
      renderHeader={null}
    />
  );

  if (isLegacy) return <LegacyGrid>{list}</LegacyGrid>;
  return (
    <LegacyView
      style={styles.mainContainer}
      ref={props.listRef}
      id="main-container"
      onClick={handleServerListBlankClick}
    >
      <ListHeader scrollbarWidth={scrollbarWidth} />
      {list}
    </LegacyView>
  );
};

const styles = StyleSheet.create({
  mainContainer: webStyle({
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    userSelect: "none",
  }),
});

export default List;

const sortButton = {
  width: "100%",
  minHeight: 0,
  borderWidth: 0,
  backgroundColor: "transparent",
  justifyContent: "flex-start",
  padding: 0,
};

const legacyGridStyles = StyleSheet.create({
  scroll: webStyle({
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    overflowX: "auto",
    backgroundColor: color.field,
  }),
  grid: { flex: 1, minHeight: 0 },
  header: {
    flexBasis: 20,
    backgroundColor: color.field,
    borderBottomWidth: 1,
    borderBottomColor: color.softEdge,
  },
  statusCell: { alignItems: "center" },
});
