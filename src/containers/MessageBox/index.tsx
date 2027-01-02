import { memo, useCallback, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Icon from "../../components/Icon";
import HoverPressable, { tintHover } from "../../components/HoverPressable";
import StaticModal from "../../components/StaticModal";
import { defaultDialogStyles } from "../../components/defaultDialogStyles";
import { defaultAppearance } from "../../constants/defaultAppearance";
import Dialog from "../Legacy/Dialog";
import { LegacyAction, LegacyActions, LegacyText } from "../Legacy/Controls";
import Text from "../../components/Text";
import { images } from "../../constants/images";
import { useMessageBox } from "../../states/messageModal";
import { useTheme } from "../../states/theme";
import { sc } from "../../utils/sizeScaler";
import { Log } from "../../utils/logger";
import { useModalPresence } from "../../hooks/useModalPresence";

const MessageBox = memo(() => {
  const { args, visible, hideMessageBox } = useMessageBox();
  const { mounted, closing } = useModalPresence(visible);
  const { theme, isLegacy, themeType } = useTheme();
  const ui = defaultAppearance[themeType];

  const handleClose = useCallback(() => {
    hideMessageBox();
  }, [hideMessageBox]);

  const handleButtonPress = useCallback(
    (button: any) => {
      try {
        button.onPress?.();
      } catch (error) {
        Log.error("Error in MessageBox button handler:", error);
      } finally {
        handleClose();
      }
    },
    [handleClose]
  );

  const dynamicStyles = useMemo(() => {
    if (!args) return {};

    const boxWidth = args.boxWidth || 300;
    const buttonWidth = args.buttonWidth || 100;

    return {
      container: {
        width: boxWidth,
        backgroundColor: ui.dialogSurface,
      },
      titleText: {
        width: Math.max(boxWidth - 70, 180),
      },
      descriptionContainer: {
        width: Math.max(boxWidth - 30, 270),
      },
      buttonContainer: {
        width: boxWidth,
      },
      button: {
        width: buttonWidth,
      },
    };
  }, [args, ui.dialogSurface]);

  if (!mounted) {
    return null;
  }

  if (isLegacy)
    return (
      <Dialog
        title={args.title}
        onClose={handleClose}
        priority
        closing={closing}
      >
        <LegacyText style={{ marginVertical: 11 }}>
          {args.description}
        </LegacyText>
        <LegacyActions>
          {args.buttons.map((button, index) => (
            <LegacyAction
              key={index}
              label={button.title}
              onPress={() => handleButtonPress(button)}
            />
          ))}
        </LegacyActions>
      </Dialog>
    );

  return (
    <StaticModal label={args.title} onDismiss={handleClose} closing={closing}>
      <View
        style={[
          defaultDialogStyles.panel,
          styles.container,
          dynamicStyles.container,
        ]}
      >
        <Text
          semibold
          size={3}
          color={theme.textPrimary}
          style={[styles.titleText, dynamicStyles.titleText]}
        >
          {args.title}
        </Text>
        <View
          style={[
            styles.descriptionContainer,
            dynamicStyles.descriptionContainer,
          ]}
        >
          <Text color={theme.textPrimary} size={2} numberOfLines={10}>
            {args.description}
          </Text>
        </View>
        <View style={[styles.buttonContainer, dynamicStyles.buttonContainer]}>
          {args.buttons?.map((button, index) => {
            const isPrimary = index === args.buttons.length - 1;
            return (
              <HoverPressable
                key={`message-box-button-${button.title}-${index}`}
                style={[
                  styles.button,
                  dynamicStyles.button,
                  {
                    backgroundColor: isPrimary ? theme.primary : ui.controlFill,
                  },
                ]}
                hoverStyle={isPrimary ? tintHover : undefined}
                onPress={() => handleButtonPress(button)}
                accessible
                role="button"
                aria-label={button.title}
              >
                <Text
                  semibold
                  color={isPrimary ? "#FFFFFF" : theme.textPrimary}
                  size={2}
                >
                  {button.title}
                </Text>
              </HoverPressable>
            );
          }) || []}
        </View>
        <HoverPressable
          style={[
            defaultDialogStyles.close,
            { backgroundColor: ui.controlFill },
          ]}
          onPress={handleClose}
          accessible
          role="button"
          aria-label="Close dialog"
        >
          <Icon
            image={images.icons.close}
            size={sc(20)}
            color={theme.textSecondary}
          />
        </HoverPressable>
      </View>
    </StaticModal>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    overflow: "hidden",
    paddingVertical: sc(15),
  },
  titleText: {
    textAlign: "center",
  },
  descriptionContainer: {
    marginTop: 5,
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-evenly",
    alignItems: "center",
    flexWrap: "wrap",
    height: 30,
    marginTop: 10,
  },
  button: {
    paddingHorizontal: sc(10),
    height: sc(36),
    marginTop: sc(5),
    borderRadius: sc(5),
    justifyContent: "center",
    alignItems: "center",
    minWidth: sc(80),
  },
});

export default MessageBox;
