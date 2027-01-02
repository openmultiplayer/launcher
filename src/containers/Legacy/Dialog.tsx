import { ReactNode, useId } from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { useTranslation } from "react-i18next";
import ModalBackdrop, {
  modalBackdropColor,
} from "../../components/ModalBackdrop";
import { useDialogFocus } from "../../hooks/useDialogFocus";
import { LegacyButton, LegacyText } from "./Controls";
import { LegacyView, legacyColor as color, webStyle } from "./styles";

export default function Dialog({
  title,
  children,
  onClose,
  wide,
  priority,
  closing,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
  priority?: boolean;
  closing?: boolean;
}) {
  const { t } = useTranslation();
  const id = useId();
  const dialogFocus = useDialogFocus(onClose);
  const { width, height } = useWindowDimensions();

  return (
    <LegacyView
      dataSet={{ modalState: closing ? "closed" : "open" }}
      style={[styles.shade, priority && styles.priority]}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <ModalBackdrop color={modalBackdropColor} />
      <LegacyView
        {...dialogFocus}
        dataSet={{ modalPanel: "dialog" }}
        role="dialog"
        aria-modal={true}
        aria-labelledby={id}
        tabIndex={-1}
        style={[
          styles.dialog,
          {
            width: Math.min(wide ? 540 : 350, width - 28),
            maxHeight: height - 26,
          },
        ]}
      >
        <View style={styles.title}>
          <LegacyText id={id} style={styles.titleText}>
            {title}
          </LegacyText>
          <LegacyButton
            style={closeStyle}
            aria-label={t("close")}
            onClick={onClose}
          >
            ×
          </LegacyButton>
        </View>
        <ScrollView style={styles.body} contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      </LegacyView>
    </LegacyView>
  );
}

const closeStyle = {
  borderWidth: 0,
  backgroundColor: "transparent",
  minWidth: 24,
  minHeight: 22,
  padding: "1px 6px",
  fontSize: 11,
};

const styles = StyleSheet.create({
  shade: webStyle({
    position: "fixed",
    inset: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 62,
  }),
  priority: { zIndex: 70 },
  dialog: webStyle({
    border: `1px solid ${color.edge}`,
    borderRadius: 5,
    overflow: "hidden",
    backgroundColor: color.surface,
    boxShadow: "0 10px 32px #170e3060",
    outlineStyle: "none",
  }),
  title: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: color.caption,
    paddingVertical: 4,
    paddingLeft: 12,
    paddingRight: 6,
    borderBottomWidth: 1,
    borderBottomColor: color.edge,
  },
  titleText: { fontWeight: "650" as "600" },
  body: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  content: { padding: 12 },
});
