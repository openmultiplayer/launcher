import { useEffect, useLayoutEffect, useRef } from "react";
import type { Browser } from "../containers/MainBody/useBrowser";
import { useGenericTempState } from "../states/genericStates";
import {
  ListPane,
  useServerInfoSelection,
} from "../states/serverInfoSelection";

const NAVIGATION_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
]);
const SERVER_ROW_HEIGHT = 34;
const LEGACY_SERVER_ROW_HEIGHT = 19;
const INFO_ROW_HEIGHT = 25;

const SCROLL_ROOTS: Record<ListPane, string[]> = {
  servers: ["main-container", "legacy-grid-scroll"],
  players: ["info-players-section", "legacy-players-section"],
  rules: ["info-rules-section", "legacy-rules-section"],
};

type RevealAlignment = "nearest" | "start" | "end";

function getScrollNode(pane: ListPane): HTMLElement | null {
  for (const id of SCROLL_ROOTS[pane]) {
    const root = document.getElementById(id);
    if (!root) continue;
    for (const candidate of [
      root,
      ...root.querySelectorAll<HTMLElement>("*"),
    ]) {
      if (candidate.clientHeight <= 0) continue;
      if (candidate.scrollHeight <= candidate.clientHeight) continue;
      const { overflowY } = getComputedStyle(candidate);
      if (overflowY === "auto" || overflowY === "scroll") return candidate;
    }
  }
  return null;
}

function getRowHeight(pane: ListPane): number {
  if (pane === "servers") {
    return document.getElementById("main-container")
      ? SERVER_ROW_HEIGHT
      : LEGACY_SERVER_ROW_HEIGHT;
  }
  if (document.getElementById(`info-${pane}-section`)) return INFO_ROW_HEIGHT;
  const row = document.querySelector<HTMLElement>(
    `[id^="legacy-${pane}-row-"]`
  );
  return row?.getBoundingClientRect().height || 21;
}

function getRowRange(
  scroll: HTMLElement,
  pane: ListPane,
  index: number,
  rowHeight: number
) {
  if (pane !== "servers") {
    const row =
      document.getElementById(`info-${pane}-row-${index}`) ??
      document.getElementById(`legacy-${pane}-row-${index}`);
    if (row) {
      const scrollRect = scroll.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();
      const top = rowRect.top - scrollRect.top + scroll.scrollTop;
      return { top, bottom: top + rowRect.height };
    }
  }
  const top = index * rowHeight;
  return { top, bottom: top + rowHeight };
}

function getPageStep(pane: ListPane, count: number): number {
  const scroll = getScrollNode(pane);
  if (!scroll) return Math.max(1, count - 1);
  const rowHeight = getRowHeight(pane);
  if (!rowHeight) return Math.max(1, count - 1);
  return Math.max(1, Math.floor(scroll.clientHeight / rowHeight) - 1);
}

function revealIndex(
  pane: ListPane,
  index: number,
  alignment: RevealAlignment
) {
  const scroll = getScrollNode(pane);
  if (!scroll) return;
  const rowHeight = getRowHeight(pane);
  if (!rowHeight) return;
  const { top, bottom } = getRowRange(scroll, pane, index, rowHeight);
  const currentTop = scroll.scrollTop;
  const viewportHeight = scroll.getBoundingClientRect().height;

  let nextTop: number | null = null;
  if (alignment === "start") {
    nextTop = top;
  } else if (alignment === "end") {
    nextTop = bottom - viewportHeight;
  } else if (top < currentTop) {
    nextTop = top;
  } else if (bottom > currentTop + viewportHeight) {
    nextTop = bottom - viewportHeight;
  }
  if (nextTop === null) return;

  const maxTop = Math.max(0, scroll.scrollHeight - scroll.clientHeight);
  const clampedTop = Math.max(0, Math.min(nextTop, maxTop));
  if (Math.abs(clampedTop - currentTop) > 0.5) scroll.scrollTop = clampedTop;
}

export function useListKeyboardNavigation(browser: Browser) {
  const activePane = useServerInfoSelection((state) => state.activePane);
  const sideSelection = useServerInfoSelection((state) => state.sideSelection);
  const { rows, selected, selectedIndex, select } = browser;
  const navigation = useRef({
    activePane,
    sideSelection,
    rows,
    selected,
    selectedIndex,
    select,
  });
  navigation.current = {
    activePane,
    sideSelection,
    rows,
    selected,
    selectedIndex,
    select,
  };

  useLayoutEffect(() => {
    if (activePane !== "servers" || selectedIndex < 0) return;
    revealIndex("servers", selectedIndex, "nearest");
  }, [activePane, selectedIndex, selected?.omp?.discordInvite]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!NAVIGATION_KEYS.has(event.key)) return;
      if (useGenericTempState.getState().filterMenu) return;
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;

      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']"))
        return;
      if (
        document.querySelector(
          '[aria-modal="true"], [role="dialog"], [role="menu"]'
        )
      )
        return;

      const currentNavigation = navigation.current;
      const count =
        currentNavigation.activePane === "servers"
          ? currentNavigation.rows.length
          : currentNavigation.activePane === "players"
            ? (currentNavigation.selected?.players.length ?? 0)
            : Object.keys(currentNavigation.selected?.rules ?? {}).length;
      const current =
        currentNavigation.activePane === "servers"
          ? currentNavigation.selectedIndex
          : currentNavigation.sideSelection?.pane ===
              currentNavigation.activePane
            ? currentNavigation.sideSelection.index
            : -1;
      if (count === 0) return;

      let next = current;
      switch (event.key) {
        case "ArrowDown":
          next = current < 0 ? 0 : Math.min(count - 1, current + 1);
          break;
        case "ArrowUp":
          next = current < 0 ? 0 : Math.max(0, current - 1);
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = count - 1;
          break;
        case "PageDown":
          next = Math.min(
            count - 1,
            Math.max(0, current) +
              getPageStep(currentNavigation.activePane, count)
          );
          break;
        case "PageUp":
          next = Math.max(
            0,
            Math.max(0, current) -
              getPageStep(currentNavigation.activePane, count)
          );
          break;
      }
      event.preventDefault();
      if (next === current) return;

      if (currentNavigation.activePane === "servers") {
        currentNavigation.selectedIndex = next;
        currentNavigation.selected = currentNavigation.rows[next];
        currentNavigation.select(currentNavigation.rows[next], true);
      } else {
        currentNavigation.sideSelection = {
          pane: currentNavigation.activePane,
          index: next,
        };
        useServerInfoSelection
          .getState()
          .selectSideItem(currentNavigation.activePane, next);
      }
      revealIndex(
        currentNavigation.activePane,
        next,
        event.key === "Home" ? "start" : event.key === "End" ? "end" : "nearest"
      );
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
}
