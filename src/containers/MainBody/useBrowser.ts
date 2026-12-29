import { useEffect, useMemo } from "react";
import { useQuery } from "../../hooks/query";
import { useGenericTempState } from "../../states/genericStates";
import { usePersistentServers, useServers } from "../../states/servers";
import { sortAndSearchInServerList } from "../../utils/helpers";
import { getServerEndpoint, Server } from "../../utils/types";

export function useBrowser() {
  const { listType, searchData } = useGenericTempState();
  const { favorites, recentlyJoined, updateInFavoritesList } =
    usePersistentServers();
  const { servers, selected, setSelected } = useServers();
  const { startQuery, stopQuery } = useQuery();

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
    return () => {
      stopQuery();
      setSelected(undefined);
    };
  }, [listType, stopQuery, setSelected]);

  useEffect(() => {
    if (listType === "favorites" && selected) updateInFavoritesList(selected);
  }, [selected, listType, updateInFavoritesList]);

  function select(server: Server) {
    stopQuery();
    setSelected(server);
    startQuery(server, listType);
  }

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
