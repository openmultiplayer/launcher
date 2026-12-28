import { useEffect, useLayoutEffect, useRef } from "react";
import type { Browser } from "../containers/MainBody/useBrowser";
import { useGenericTempState } from "../states/genericStates";
import { useJoinServerPrompt } from "../states/joinServerPrompt";
import {
  ListPane,
  SideListPane,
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
const OPEN_OVERLAY_SELECTOR =
  '[aria-modal="true"], [role="dialog"], [role="menu"]';
const SIDE_ROW_SELECTORS: Record<SideListPane, string> = {
  players: '[id^="info-players-row-"], [id^="legacy-players-row-"]',
  rules: '[id^="info-rules-row-"], [id^="legacy-rules-row-"]',
};

const SCROLL_ROOTS: Record<ListPane, string[]> = {
  servers: ["main-container", "legacy-grid-scroll"],
  players: ["info-players-section", "legacy-players-section"],
  rules: ["info-rules-section", "legacy-rules-section"],
};

type RevealAlignment = "nearest" | "start" | "end";

function isServerListFocus(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (
    target.closest(
      "button, input, textarea, select, a[href], [contenteditable='true']"
    )
  )
    return false;
  return !!(
    target.closest("[data-row-index]") ||
    target.closest('[data-legacy-server-row], [id^="server-row-"]') ||
    target.id === "legacy-grid" ||
    target.id === "main-container" ||
    target.id === "legacy-grid-scroll"
  );
}

function getServerRowIndex(target: EventTarget | null): number | null {
  if (!(target instanceof Element)) return null;
  const row = target.closest<HTMLElement>("[data-row-index]");
  if (!row) return null;
  const index = Number(row.dataset.rowIndex);
  return Number.isInteger(index) && index >= 0 ? index : null;
}

function getSideListPane(target: EventTarget | null): SideListPane | null {
  if (!(target instanceof Element)) return null;
  if (target.closest(SIDE_ROW_SELECTORS.players)) return "players";
  if (target.closest(SIDE_ROW_SELECTORS.rules)) return "rules";
  return null;
}

function isSideListFocus(target: EventTarget | null): boolean {
  return getSideListPane(target) !== null;
}

function hasOpenOverlay(): boolean {
  return !!document.querySelector(OPEN_OVERLAY_SELECTOR);
}

function focusRowAtIndex(index: number): boolean {
  const row = document.querySelector<HTMLElement>(
    `[data-row-index="${index}"]`
  );
  if (!row) return false;

  const target = row.hasAttribute("tabindex")
    ? row
    : (row.querySelector<HTMLElement>(`[id="server-row-${index}"]`) ??
      row.querySelector<HTMLElement>("[tabindex]") ??
      row);
  target.focus({ preventScroll: true });
  return (
    document.activeElement === target || row.contains(document.activeElement)
  );
}

function focusSideRow(pane: SideListPane, index: number): boolean {
  const row =
    document.getElementById(`info-${pane}-row-${index}`) ??
    document.getElementById(`legacy-${pane}-row-${index}`);
  if (!row) return false;
  row.focus({ preventScroll: true });
  return document.activeElement === row || row.contains(document.activeElement);
}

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
    let keyboardSelection = false;
    let focusFrame: number | null = null;

    const stopRowFocus = () => {
      if (focusFrame !== null) {
        cancelAnimationFrame(focusFrame);
        focusFrame = null;
      }
    };

    const focusSelectedRow = (
      pane: ListPane,
      index: number,
      remainingFrames = 20
    ) => {
      stopRowFocus();
      const attempt = () => {
        focusFrame = null;
        if (hasOpenOverlay()) return;
        const focused =
          pane === "servers"
            ? focusRowAtIndex(index)
            : focusSideRow(pane, index);
        if (focused) return;
        if (remainingFrames <= 0) return;
        remainingFrames--;
        focusFrame = requestAnimationFrame(attempt);
      };
      attempt();
    };

    const onEnter = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.isComposing) return;
      if (event.defaultPrevented || event.altKey || event.metaKey) return;
      if (useGenericTempState.getState().filterMenu) return;
      if (document.querySelector('[data-dragging="true"]')) return;
      if (hasOpenOverlay()) return;

      const currentNavigation = navigation.current;
      const sideListFocused = isSideListFocus(event.target);
      if (sideListFocused || currentNavigation.activePane !== "servers") {
        if (sideListFocused || isServerListFocus(event.target)) {
          event.preventDefault();
          event.stopPropagation();
        }
        return;
      }
      const pageHasFocus =
        event.target === document.body ||
        event.target === document.documentElement;
      if (
        !isServerListFocus(event.target) &&
        !(keyboardSelection && pageHasFocus)
      )
        return;

      const focusedIndex = getServerRowIndex(event.target);
      const focusedServer =
        focusedIndex === null
          ? undefined
          : currentNavigation.rows[focusedIndex];
      const server = keyboardSelection
        ? (currentNavigation.selected ?? focusedServer)
        : (focusedServer ?? currentNavigation.selected);
      if (!server) return;

      event.preventDefault();
      event.stopPropagation();
      stopRowFocus();
      if (keyboardSelection && currentNavigation.selectedIndex >= 0)
        focusRowAtIndex(currentNavigation.selectedIndex);
      currentNavigation.select(server);
      const { setServer, showPrompt } = useJoinServerPrompt.getState();
      setServer(server);
      showPrompt(true);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Tab") {
        if (!hasOpenOverlay()) keyboardSelection = false;
        stopRowFocus();
        return;
      }
      if (!NAVIGATION_KEYS.has(event.key)) return;
      if (useGenericTempState.getState().filterMenu) return;
      if (event.defaultPrevented || event.altKey || event.metaKey) return;

      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']"))
        return;
      if (hasOpenOverlay()) return;

      const currentNavigation = navigation.current;
      const sidePane = getSideListPane(target);
      const pageHasFocus =
        target === document.body || target === document.documentElement;
      const pane: ListPane | null =
        sidePane ??
        (isServerListFocus(target)
          ? "servers"
          : pageHasFocus
            ? currentNavigation.activePane
            : null);
      if (!pane) return;

      const count =
        pane === "servers"
          ? currentNavigation.rows.length
          : pane === "players"
            ? (currentNavigation.selected?.players.length ?? 0)
            : Object.keys(currentNavigation.selected?.rules ?? {}).length;
      const current =
        pane === "servers"
          ? currentNavigation.selectedIndex
          : currentNavigation.sideSelection?.pane === pane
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
            Math.max(0, current) + getPageStep(pane, count)
          );
          break;
        case "PageUp":
          next = Math.max(0, Math.max(0, current) - getPageStep(pane, count));
          break;
      }
      event.preventDefault();
      const alignment =
        event.key === "Home"
          ? "start"
          : event.key === "End"
            ? "end"
            : "nearest";

      if (pane === "servers") {
        keyboardSelection = true;
        if (next !== current) {
          currentNavigation.selectedIndex = next;
          currentNavigation.selected = currentNavigation.rows[next];
          currentNavigation.select(currentNavigation.rows[next], true);
          revealIndex("servers", next, alignment);
        }
        focusSelectedRow("servers", next);
        return;
      }

      keyboardSelection = false;
      if (next !== current) {
        currentNavigation.sideSelection = {
          pane,
          index: next,
        };
        useServerInfoSelection.getState().selectSideItem(pane, next);
        revealIndex(pane, next, alignment);
      }
      focusSelectedRow(pane, next);
    };
    const onPointerDown = (event: PointerEvent) => {
      stopRowFocus();
      const target = event.target;
      if (target instanceof Element && target.closest(OPEN_OVERLAY_SELECTOR))
        return;
      keyboardSelection = false;
    };
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      const target = event.target;
      if (
        !(target instanceof Element) ||
        !target.closest("#main-container, #legacy-grid-scroll")
      )
        return;

      event.preventDefault();
      const scroll = getScrollNode("servers");
      if (!scroll) return;

      const delta =
        event.deltaMode === 1
          ? event.deltaY * getRowHeight("servers")
          : event.deltaMode === 2
            ? event.deltaY * scroll.clientHeight
            : event.deltaY;
      if (delta) scroll.scrollTop += delta;
    };

    document.addEventListener("keydown", onEnter, true);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("wheel", onWheel, {
      capture: true,
      passive: false,
    });
    return () => {
      stopRowFocus();
      document.removeEventListener("keydown", onEnter, true);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("wheel", onWheel, true);
    };
  }, []);
}
