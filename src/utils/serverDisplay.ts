import { PING_TIMEOUT_VALUE } from "../constants/server";
import { getServerEndpoint, type Server } from "./types";

export const MISSING_SERVER_VALUE = "-";

const DASH_ONLY = /^[-\u2013\u2014\s]+$/;

export function formatServerValue(value?: string | null): string {
  const text = value?.trim();
  return !text || DASH_ONLY.test(text) ? MISSING_SERVER_VALUE : text;
}

export function formatServerPing(ping?: number, withUnit = false): string {
  if (
    typeof ping !== "number" ||
    !Number.isFinite(ping) ||
    ping <= 0 ||
    ping >= PING_TIMEOUT_VALUE
  )
    return MISSING_SERVER_VALUE;
  return withUnit ? `${ping} ms` : String(ping);
}

export function getServerBannerUrls(
  server: Pick<Server, "omp"> | undefined,
  dark: boolean
): string[] {
  const preferred = dark ? server?.omp?.bannerDark : server?.omp?.bannerLight;
  const alternate = dark ? server?.omp?.bannerLight : server?.omp?.bannerDark;

  return [preferred, alternate]
    .map((url) => url?.trim())
    .filter(
      (url, index, urls): url is string => !!url && urls.indexOf(url) === index
    );
}

export function summarizeServers(rows: readonly Server[], locale = "en") {
  const seen = new Set<string>();
  let players = 0;
  let slots = 0;

  for (const row of rows) {
    const endpoint = getServerEndpoint(row);
    if (seen.has(endpoint)) continue;
    seen.add(endpoint);
    if (Number.isFinite(row.playerCount) && row.playerCount > 0)
      players += row.playerCount;
    if (Number.isFinite(row.maxPlayers) && row.maxPlayers > 0)
      slots += row.maxPlayers;
  }

  const format = new Intl.NumberFormat(locale);
  return {
    count: seen.size,
    servers: format.format(seen.size),
    players: format.format(players),
    slots: format.format(slots),
  };
}
