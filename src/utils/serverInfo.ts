import { Clipboard } from "@react-native-clipboard/clipboard/dist/Clipboard.web";
import { Server, getServerEndpoint } from "./types";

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
Ping: ${server.ping}
Mode: ${server.gameMode}
Language: ${server.language}
Using open.mp: ${server.usingOmp ? "Yes" : "No"}`;
}
