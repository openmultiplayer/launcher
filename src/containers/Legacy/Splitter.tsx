import { KeyboardEvent, PointerEvent } from "react";
import { StyleSheet, View } from "react-native";
import { legacyColor as color } from "./styles";

export default function Splitter({
  axis,
  name,
  value,
  min,
  max,
  initial,
  onChange,
}: {
  axis: "x" | "y";
  name: string;
  value: number;
  min: number;
  max: number;
  initial: number;
  onChange: (value: number) => void;
}) {
  function adjust(next: number) {
    onChange(Math.max(min, Math.min(max, next)));
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const bounds = event.currentTarget.parentElement?.getBoundingClientRect();
    if (!bounds) return;
    adjust(
      axis === "x"
        ? (bounds.right - event.clientX) / bounds.width
        : (event.clientY - bounds.top) / bounds.height
    );
  }

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    const delta =
      axis === "x"
        ? { ArrowLeft: 0.02, ArrowRight: -0.02 }
        : { ArrowUp: -0.02, ArrowDown: 0.02 };
    const change = delta[event.key as keyof typeof delta];
    if (event.key === "Home") adjust(initial);
    else if (change) adjust(value + change);
    else return;
    event.preventDefault();
  }

  return (
    <div
      style={{
        position: "relative",
        touchAction: "none",
        flex: "0 0 8px",
        cursor: axis === "x" ? "col-resize" : "row-resize",
      }}
      role="separator"
      tabIndex={0}
      aria-label={name}
      aria-orientation={axis === "x" ? "vertical" : "horizontal"}
      aria-valuenow={Math.round(value * 100)}
      aria-valuemin={min * 100}
      aria-valuemax={max * 100}
      onPointerDown={(event) =>
        event.currentTarget.setPointerCapture(event.pointerId)
      }
      onPointerMove={pointerMove}
      onKeyDown={keyDown}
      onDoubleClick={() => adjust(initial)}
    >
      <View
        pointerEvents="none"
        style={[
          styles.handle,
          axis === "x" ? styles.vertical : styles.horizontal,
        ]}
      />
    </div>
  );
}

const styles = StyleSheet.create({
  handle: {
    position: "absolute",
    backgroundColor: color.edge,
    borderRadius: 2,
  },
  vertical: { top: "30%", bottom: "30%", left: 3, right: 3 },
  horizontal: { top: 3, bottom: 3, left: "30%", right: "30%" },
});
