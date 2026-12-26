import { invoke } from "@tauri-apps/api";
import {
  appWindow,
  LogicalPosition,
  LogicalSize,
  type PhysicalSize,
} from "@tauri-apps/api/window";
import {
  lazy,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { StyleSheet, View } from "react-native";
import { DEBUG_MODE, IN_GAME, IN_GAME_PROCESS_ID } from "./constants/app";
import LoadingScreen from "./containers/LoadingScreen";
import NavBar from "./containers/NavBar";
import { useIsWine, useWineCursorReset } from "./hooks/wine";
import WindowTitleBar from "./containers/WindowTitleBar";
import { changeLanguage } from "./locales";
import { useGenericPersistentState } from "./states/genericStates";
import { usePersistentServers } from "./states/servers";
import { useTheme } from "./states/theme";
import { throttle } from "./utils/debounce";
import {
  checkIfProcessAlive,
  fetchServers,
  fetchUpdateInfo,
  generateLanguageFilters,
} from "./utils/helpers";
import PerformanceMonitor from "./utils/performance";
import { PING_TIMEOUT_VALUE } from "./utils/query";
import { defaultAppearance, defaultSize } from "./constants/defaultAppearance";
import "./containers/Legacy/accessibility.css";
import { legacyThemeStyle } from "./containers/Legacy/styles";

const LOADING_WINDOW_SIZE = new LogicalSize(250, 300);
const DEFAULT_WINDOW_SIZE = new LogicalSize(1000, 700);

// Lazy load heavy components for better initial load time
const MainView = lazy(() => import("./containers/MainBody"));
const AddThirdPartyServerModal = lazy(
  () => import("./containers/AddThirdPartyServer")
);
const ExternalServerHandler = lazy(
  () => import("./containers/ExternalServerHandler")
);
const JoinServerPrompt = lazy(() => import("./containers/JoinServerPrompt"));
const MessageBox = lazy(() => import("./containers/MessageBox"));
const Notification = lazy(() => import("./containers/Notification"));
const ContextMenu = lazy(() => import("./containers/ServerContextMenu"));
const SettingsModal = lazy(() => import("./containers/Settings"));

const App = memo(() => {
  const [loading, setLoading] = useState(!IN_GAME);
  const [maximized, setMaximized] = useState(false);
  const isWine = useIsWine();
  useWineCursorReset(isWine && !IN_GAME);
  const { theme, themeType, isLegacy } = useTheme();
  const { language } = useGenericPersistentState();
  const windowSize = useRef<PhysicalSize>();
  const mainWindowSize = useRef<LogicalSize>();
  const processCheckInterval = useRef<NodeJS.Timeout>();

  const windowResizeListener = useCallback(
    throttle(async ({ payload }: { payload: PhysicalSize }) => {
      const endTimer = PerformanceMonitor.time("window-resize");

      try {
        const hasChanged =
          payload.width !== windowSize.current?.width ||
          payload.height !== windowSize.current?.height;

        if (hasChanged) {
          const isMaximized = await appWindow.isMaximized();
          setMaximized(isMaximized);
          windowSize.current = payload;
        }
      } finally {
        endTimer();
      }
    }, 100), // Increased throttle delay for better performance
    []
  );

  const initializeApp = useCallback(async () => {
    const endTimer = PerformanceMonitor.time("app-initialization");

    try {
      const [innerSize, scaleFactor] = await Promise.all([
        appWindow.innerSize(),
        appWindow.scaleFactor(),
      ]);

      mainWindowSize.current = innerSize.toLogical(scaleFactor);

      // If the window is already at the loading size (e.g. after a reload),
      // do not capture it as the main window size.
      if (
        mainWindowSize.current.width === LOADING_WINDOW_SIZE.width &&
        mainWindowSize.current.height === LOADING_WINDOW_SIZE.height
      ) {
        mainWindowSize.current = DEFAULT_WINDOW_SIZE;
      }

      // Set window attributes for loading screen
      await Promise.all([
        appWindow.setSize(LOADING_WINDOW_SIZE),
        appWindow.setResizable(false),
        appWindow.center(),
      ]);

      // Under Wine the window starts hidden (src-tauri/src/main.rs)
      if (!IN_GAME && !(await appWindow.isVisible())) {
        await appWindow.show();
      }

      // Reset favorite server list outdated cached data
      const { favorites, updateInFavoritesList } =
        usePersistentServers.getState();
      if (Array.isArray(favorites) && favorites.length > 0) {
        favorites.forEach((server) => {
          server.ping = PING_TIMEOUT_VALUE;
          server.playerCount = 0;
          server.players = [];
          server.rules = {} as typeof server.rules;
          server.hasPassword = false;
          updateInFavoritesList(server);
        });
      }

      // Run independent operations in parallel
      await Promise.all([
        // Start these operations without waiting
        fetchServers(),
        generateLanguageFilters(),
        ...(IN_GAME ? [] : [fetchUpdateInfo()]),
      ]);
    } finally {
      endTimer();
    }
  }, []);

  useEffect(() => {
    changeLanguage(language as any);
  }, [language]);

  useEffect(() => {
    if (!loading) {
      const targetSize = mainWindowSize.current || DEFAULT_WINDOW_SIZE;

      Promise.all([
        appWindow.setResizable(true),
        appWindow.setSize(targetSize),
      ]);

      if (!IN_GAME) {
        appWindow.center();
      }
    }
  }, [loading]);

  useEffect(() => {
    let killResizeListener: (() => void) | null = null;

    const setupListeners = async () => {
      // Optimize context menu handler
      if (!DEBUG_MODE) {
        const handleContextMenu = (event: Event) => {
          event.preventDefault();
        };
        document.addEventListener("contextmenu", handleContextMenu, {
          passive: false,
        });
      }

      killResizeListener = await appWindow.onResized(windowResizeListener);
    };

    const setupGameMonitoring = () => {
      if (IN_GAME) {
        processCheckInterval.current = setInterval(async () => {
          try {
            const isAlive = await checkIfProcessAlive(IN_GAME_PROCESS_ID);
            if (!isAlive) {
              await invoke("send_message_to_game", {
                id: IN_GAME_PROCESS_ID,
                message: "close_overlay",
              });
              setTimeout(() => appWindow.close(), 300);
            }
          } catch (error) {
            console.error("Game process check failed:", error);
          }
        }, 1000); // Reduced frequency for better performance
      }
    };

    setupListeners();
    initializeApp();
    setupGameMonitoring();

    if (IN_GAME) {
      setInterval(async () => {
        appWindow.setPosition(new LogicalPosition(-15000, -15000));

        const visible = await appWindow.isVisible();
        if (!visible) {
          appWindow.show();
        }
      }, 100);
    }

    return () => {
      killResizeListener?.();
      if (processCheckInterval.current) {
        clearInterval(processCheckInterval.current);
      }
    };
  }, [windowResizeListener, initializeApp]);

  useEffect(() => {
    // Refetch the server list once we get a connection back
    const handleOnline = () => {
      fetchServers();
    };

    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, []);

  const handleLoadingEnd = useCallback(async () => {
    const endTimer = PerformanceMonitor.time("loading-end");
    setLoading(false);
    endTimer();
  }, []);

  const borderless = maximized || IN_GAME || isWine;

  const appStyle = useMemo(
    () => [styles.app, { padding: borderless ? 0 : 4 }],
    [borderless]
  );

  const appViewStyle = useMemo(
    () => [
      styles.appView,
      {
        borderRadius: borderless ? 0 : isLegacy ? 5 : 10,
        backgroundColor: isLegacy
          ? theme.secondary
          : defaultAppearance[themeType].window,
      },
    ],
    [borderless, isLegacy, theme.secondary, themeType]
  );

  if (loading) {
    return <LoadingScreen onEnd={handleLoadingEnd} />;
  }

  return (
    <View style={appStyle} key={language}>
      <View
        style={[
          appViewStyle,
          isLegacy && legacyThemeStyle(themeType === "dark"),
        ]}
        id={isLegacy ? `legacy-${themeType}` : `default-${themeType}`}
      >
        <WindowTitleBar />
        <View style={[styles.appBody, isLegacy && styles.legacyBody]}>
          {!isLegacy && <NavBar />}
          <MainView />
          <ContextMenu />
          <JoinServerPrompt />
          <SettingsModal />
          <AddThirdPartyServerModal />
          <ExternalServerHandler />
          <Notification />
          <MessageBox />
        </View>
      </View>
    </View>
  );
});

App.displayName = "App";

const styles = StyleSheet.create({
  app: {
    // @ts-ignore
    height: "100vh",
    // @ts-ignore
    width: "100vw",
  },
  appView: {
    height: "100%",
    width: "100%",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.6,
    shadowRadius: 4.65,
  },
  legacyBody: { paddingHorizontal: 0, paddingBottom: 0 },
  appBody: {
    flex: 1,
    width: "100%",
    paddingHorizontal: defaultSize.gutter,
    paddingBottom: 10,
  },
});

export default App;
