import { useLayoutEffect, useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { defaultAppearance } from "../constants/defaultAppearance";
import { images } from "../constants/images";
import { useTheme } from "../states/theme";
import Icon from "./Icon";
import "./remoteImage.css";

type ImageStatus = "loading" | "loaded" | "error";

interface LoadAttempt {
  key: string;
  index: number;
  status: ImageStatus;
}

interface RemoteImageProps {
  src?: string;
  fallbackSrc?: string;
  alt?: string;
  style?: StyleProp<ViewStyle>;
}

const PLACEHOLDER_DELAY_MS = 200;

function cleanSource(source?: string) {
  return source?.trim() || "";
}

export default function RemoteImage({
  src,
  fallbackSrc,
  alt = "",
  style,
}: RemoteImageProps) {
  const { theme, themeType, isLegacy } = useTheme();
  const primary = cleanSource(src);
  const secondary = cleanSource(fallbackSrc);
  const candidates = [primary, secondary].filter(
    (source, index, sources) => !!source && sources.indexOf(source) === index
  );
  const sourceKey = candidates.join("\n");
  const [attempt, setAttempt] = useState<LoadAttempt>({
    key: sourceKey,
    index: 0,
    status: "loading",
  });
  const current =
    attempt.key === sourceKey
      ? attempt
      : { key: sourceKey, index: 0, status: "loading" as const };
  const activeSrc = candidates[current.index];
  const [skeletonVisible, setSkeletonVisible] = useState(false);
  const placeholderColor = isLegacy
    ? theme.itemBackgroundColor
    : defaultAppearance[themeType].stripe;
  const placeholderSheen = isLegacy
    ? theme.serverListItemBackgroundColor
    : defaultAppearance[themeType].hover;

  useLayoutEffect(() => {
    if (current.status !== "loading") {
      setSkeletonVisible(false);
      return;
    }
    setSkeletonVisible(false);
    const timeout = window.setTimeout(
      () => setSkeletonVisible(true),
      PLACEHOLDER_DELAY_MS
    );
    return () => window.clearTimeout(timeout);
  }, [current.status, sourceKey]);

  if (!activeSrc) return null;

  if (current.status === "error") {
    return (
      <View
        style={[styles.container, { backgroundColor: placeholderColor }, style]}
      >
        <div className="remote-image__failure" aria-hidden>
          <Icon
            svg
            image={images.icons.imageFailed}
            size={24}
            color={theme.textSecondary}
          />
        </div>
      </View>
    );
  }

  const handleLoad = () => {
    setAttempt({ key: sourceKey, index: current.index, status: "loaded" });
  };

  const handleError = () => {
    const nextIndex = current.index + 1;
    setAttempt(
      nextIndex < candidates.length
        ? { key: sourceKey, index: nextIndex, status: "loading" }
        : { key: sourceKey, index: current.index, status: "error" }
    );
  };

  const showSkeleton = current.status === "loading" && skeletonVisible;

  return (
    <View
      style={[styles.container, { backgroundColor: placeholderColor }, style]}
    >
      <img
        key={`${sourceKey}:${current.index}`}
        className="remote-image__image"
        data-loaded={current.status === "loaded"}
        src={activeSrc}
        alt={alt}
        draggable={false}
        decoding="async"
        onLoad={handleLoad}
        onError={handleError}
      />
      {showSkeleton && (
        <div
          className="remote-image__placeholder"
          style={{ backgroundColor: placeholderColor }}
          aria-hidden
        >
          <div
            className="remote-image__shimmer"
            style={{
              backgroundImage: `linear-gradient(100deg, transparent 25%, ${placeholderSheen} 50%, transparent 75%)`,
            }}
          />
        </div>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
    flexShrink: 0,
    overflow: "hidden",
  },
});
