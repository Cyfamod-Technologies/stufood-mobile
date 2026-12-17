import { useColumnStyle } from "~/components/content-column";
import { useEffect, useState, type ReactNode } from "react";
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { useReducedMotion } from "react-native-reanimated";
import { RoundIconButton } from "~/components/ui/round-icon-button";
import { Text } from "~/components/ui/text";

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Set when the sheet focuses an input itself, so the keyboard stays up on open. */
  autoFocusInput?: boolean;
}

// Keyboard height while it is visible (0 otherwise). Tracked here because a
// Modal is its own window, so screen-level keyboard avoidance doesn't reach it.
function useKeyboardHeight(active: boolean) {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (!active) return;
    const ios = Platform.OS === "ios";
    const show = Keyboard.addListener(
      ios ? "keyboardWillChangeFrame" : "keyboardDidShow",
      (e) => setHeight(Math.max(0, e.endCoordinates.height)),
    );
    const hide = Keyboard.addListener(
      ios ? "keyboardWillHide" : "keyboardDidHide",
      () => setHeight(0),
    );
    return () => {
      show.remove();
      hide.remove();
      setHeight(0);
    };
  }, [active]);
  return height;
}

// Modal sheet (boards): `scrim` backdrop (tap to close), card surface with a
// 28px top radius and hairline, 44x5 grabber, 22/28 bold title and a 44px round
// close button. Slides up natively; with "Reduce motion" on it fades instead. Used for pickers, filters and the "what do you want to add"
// chooser.
export function BottomSheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  autoFocusInput,
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const keyboardHeight = useKeyboardHeight(visible);
  const { height: windowHeight } = useWindowDimensions();
  // On tablets the sheet is a centred column instead of spanning the width.
  const column = useColumnStyle("form");

  // A focused field on the screen underneath would otherwise leave the keyboard
  // covering the sheet.
  useEffect(() => {
    if (visible && !autoFocusInput) Keyboard.dismiss();
  }, [visible, autoFocusInput]);

  const keyboardOpen = keyboardHeight > 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduced ? "fade" : "slide"}
      onRequestClose={onClose}
      // iOS gives focus back to the field that was focused before the sheet
      // opened once the Modal closes, which reopens the keyboard (F-066).
      onDismiss={autoFocusInput ? undefined : () => Keyboard.dismiss()}
      statusBarTranslucent
    >
      <View
        className="flex-1 justify-end"
        style={{ paddingBottom: keyboardHeight }}
      >
        <Pressable
          accessibilityLabel="Close"
          onPress={onClose}
          className="absolute inset-0"
          style={{ backgroundColor: colors.scrim }}
        />
        <View
          className="gap-3 rounded-t-sheet border border-b-0 border-card-border bg-card px-5 pt-3"
          style={[
            SHADOWS.sheet,
            column,
            {
              paddingBottom:
                (keyboardOpen ? 0 : Math.max(insets.bottom, 12)) + 12,
              maxHeight: windowHeight - keyboardHeight - insets.top - 8,
            },
          ]}
        >
          <View className="h-[5px] w-11 self-center rounded-full bg-border-strong" />
          <View className="flex-row items-center justify-between gap-3">
            <View className="min-w-0 flex-1">
              <Text variant="sheetTitle">{title}</Text>
              {subtitle ? (
                <Text
                  tone="muted"
                  className="font-sans-medium text-[15px] leading-5"
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <RoundIconButton icon="close" label="Close" onPress={onClose} />
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}
