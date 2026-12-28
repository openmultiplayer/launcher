import { useCallback, useEffect, useMemo, useRef } from "react";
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

  const rows = useMemo(() => {
    const source =
      listType === "favorites"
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
  }, [favorites, recentlyJoined, servers, listType, searchData, hasSorting]);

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
      stopQuery();
      cancelPendingQuery();
      useServerInfoSelection.setState({
        activePane: "servers",
        sideSelection: null,
      });
      setSelected(server);
      if (delayQuery) {
        pendingQuery.current = setTimeout(() => {
          pendingQuery.current = null;
          startQuery(server, listType);
        }, 120);
      } else {
        startQuery(server, listType);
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
