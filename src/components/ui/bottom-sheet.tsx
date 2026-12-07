import type { ReactNode } from "react";
import { Modal, Pressable, View } from "react-native";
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
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const reduced = useReducedMotion();

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduced ? "fade" : "slide"}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View className="flex-1 justify-end">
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
            { paddingBottom: Math.max(insets.bottom, 12) + 12 },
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
