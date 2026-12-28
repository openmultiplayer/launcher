import { StyleSheet, type ViewStyle } from "react-native";
import { LegacyView } from "../containers/Legacy/styles";
import { useDialogFocus } from "../hooks/useDialogFocus";
import ModalBackdrop from "./ModalBackdrop";

interface IProps {
  onDismiss: () => void;
  children: React.ReactNode;
  label: string;
  closing?: boolean;
}

const StaticModal = ({ onDismiss, label, children, closing }: IProps) => {
  const dialogFocus = useDialogFocus(onDismiss);

  return (
    <div
      {...dialogFocus}
      data-modal-state={closing ? "closed" : "open"}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 61,
        outlineStyle: "none",
      }}
    >
      <ModalBackdrop />
      <LegacyView
        style={styles.dismissLayer}
        tabIndex={-1}
        aria-hidden
        onClick={onDismiss}
      />
      <LegacyView style={styles.center} dataSet={{ modalPanel: "dialog" }}>
        {children}
      </LegacyView>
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
    pointerEvents: "box-none",
  },
});

export default StaticModal;
