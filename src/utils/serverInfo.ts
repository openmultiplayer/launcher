import { Clipboard } from "@react-native-clipboard/clipboard/dist/Clipboard.web";
import { Server, getServerEndpoint } from "./types";
import { formatServerPing, formatServerValue } from "./serverDisplay";

export function copyServerAddress(server: Server) {
  Clipboard.setString(getServerEndpoint(server));
}

export function copyServerInfo(server: Server) {
  Clipboard.setString(formatServerInfo(server));
}

function formatServerInfo(server: Server) {
  return `HostName: ${server.hostname}
Address: ${getServerEndpoint(server)}
Players: ${server.playerCount} / ${server.maxPlayers}
Ping: ${formatServerPing(server.ping)}
Mode: ${formatServerValue(server.gameMode)}
Language: ${formatServerValue(server.language)}
Using open.mp: ${server.usingOmp ? "Yes" : "No"}`;
}
