import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "../../hooks/query";
import { useGenericTempState } from "../../states/genericStates";
import { usePersistentServers, useServers } from "../../states/servers";
import { sortAndSearchInServerList } from "../../utils/helpers";
import { getServerEndpoint, Server } from "../../utils/types";
import { useServerInfoSelection } from "../../states/serverInfoSelection";

export function useBrowser() {
  const { listType, searchData } = useGenericTempState();
  const { favorites, recentlyJoined, updateInFavoritesList } =
    usePersistentServers();
  const { servers, selected, setSelected } = useServers();
  const { startQuery, stopQuery } = useQuery();
  const pendingQuery = useRef<NodeJS.Timeout | null>(null);
  const [updatesPaused, setUpdatesPaused] = useState(false);
  const updatesPausedRef = useRef(false);
  const pressedControlKeys = useRef(new Set<string>());
  const pausedSource = useRef<{
    servers: Server[];
    favorites: Server[];
    recentlyJoined: Server[];
  } | null>(null);
  const currentSource = useRef({ servers, favorites, recentlyJoined });
  currentSource.current = { servers, favorites, recentlyJoined };
  const cancelPendingQuery = useCallback(() => {
    if (pendingQuery.current) {
      clearTimeout(pendingQuery.current);
      pendingQuery.current = null;
    }
  }, []);

  const hasFilters = !!(
    searchData.query ||
    searchData.languages.length ||
    searchData.nonEmpty ||
    searchData.unpassworded ||
    searchData.ompOnly ||
    searchData.notFull
  );
  const hasSorting = [
    searchData.sortName,
    searchData.sortMode,
    searchData.sortPing,
    searchData.sortPlayer,
  ].some((sort) => sort !== "none");

  useEffect(() => {
    const resume = () => {
      if (!updatesPausedRef.current) return;
      updatesPausedRef.current = false;
      pausedSource.current = null;
      setUpdatesPaused(false);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Control") return;
      const code = event.code || "Control";
      if (pressedControlKeys.current.has(code)) return;
      pressedControlKeys.current.add(code);
      if (updatesPausedRef.current) return;

      pausedSource.current = {
        servers: currentSource.current.servers,
        favorites: currentSource.current.favorites,
        recentlyJoined: currentSource.current.recentlyJoined,
      };
      updatesPausedRef.current = true;
      setUpdatesPaused(true);
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key !== "Control") return;
      pressedControlKeys.current.delete(event.code || "Control");
      if (!pressedControlKeys.current.size) resume();
    };

    const onWindowBlur = () => {
      pressedControlKeys.current.clear();
      resume();
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("blur", onWindowBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("blur", onWindowBlur);
    };
  }, []);

  const rows = useMemo(() => {
    const snapshot = updatesPaused ? pausedSource.current : null;
    const source = snapshot
      ? listType === "favorites"
        ? snapshot.favorites
        : listType === "recentlyjoined"
          ? snapshot.recentlyJoined
          : snapshot.servers
      : listType === "favorites"
        ? favorites
        : listType === "recentlyjoined"
          ? recentlyJoined
          : servers;
    const visible = sortAndSearchInServerList(
      source,
      searchData,
      listType === "partners"
    );
    return listType === "recentlyjoined" && !hasSorting
      ? visible.reverse()
      : visible;
  }, [
    favorites,
    recentlyJoined,
    servers,
    listType,
    searchData,
    hasSorting,
    updatesPaused,
  ]);

  const selectedId = selected && getServerEndpoint(selected);
  const selectedIndex = selectedId
    ? rows.findIndex((row) => getServerEndpoint(row) === selectedId)
    : -1;

  useEffect(() => {
    useServerInfoSelection.setState({
      sideSelection: null,
    });
  }, [selectedId]);

  useEffect(() => {
    return () => {
      cancelPendingQuery();
      stopQuery();
      setSelected(undefined);
      useServerInfoSelection.setState({
        activePane: "servers",
        sideSelection: null,
      });
    };
  }, [listType, stopQuery, setSelected, cancelPendingQuery]);

  useEffect(() => {
    if (listType === "favorites" && selected) updateInFavoritesList(selected);
  }, [selected, listType, updateInFavoritesList]);

  const select = useCallback(
    (server: Server, delayQuery = false) => {
      const source =
        listType === "favorites"
          ? currentSource.current.favorites
          : listType === "recentlyjoined"
            ? currentSource.current.recentlyJoined
            : currentSource.current.servers;
      const endpoint = getServerEndpoint(server);
      const liveServer =
        source.find((row) => getServerEndpoint(row) === endpoint) ?? server;

      stopQuery();
      cancelPendingQuery();
      useServerInfoSelection.setState({
        activePane: "servers",
        sideSelection: null,
      });
      setSelected(liveServer);
      if (delayQuery) {
        pendingQuery.current = setTimeout(() => {
          pendingQuery.current = null;
          startQuery(liveServer, listType);
        }, 120);
      } else {
        startQuery(liveServer, listType);
      }
    },
    [cancelPendingQuery, listType, startQuery, stopQuery, setSelected]
  );

  return {
    rows,
    selected,
    selectedIndex,
    select,
    hasFilters,
    canReorder: listType === "favorites" && !hasFilters && !hasSorting,
  };
}

export type Browser = ReturnType<typeof useBrowser>;
