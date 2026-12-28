import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { useDialogFocus } from "../hooks/useDialogFocus";
import ModalBackdrop from "./ModalBackdrop";

interface IProps {
  onDismiss: () => void;
  children: React.ReactNode;
  label: string;
}

const StaticModal = ({ onDismiss, label, children }: IProps) => {
  const dialogFocus = useDialogFocus(onDismiss);

  return (
    <div
      {...dialogFocus}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 61,
        outlineStyle: "none",
      }}
    >
      <ModalBackdrop />
      <Pressable
        style={styles.dismissLayer}
        focusable={false}
        onPress={onDismiss}
      />
      <View style={styles.center} pointerEvents="box-none">
        {children}
      </View>
    </div>
  );
};

const styles = StyleSheet.create({
  dismissLayer: {
    ...StyleSheet.absoluteFillObject,
    ...({ cursor: "default" } as ViewStyle),
  },
  center: {
    position: "fixed" as ViewStyle["position"],
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default StaticModal;
