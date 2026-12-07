import type { ComponentProps } from "react";
import { Pressable, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "~/components/ui/text";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { notifyInfo } from "~/lib/utils/toast";

type Provider = "google" | "apple";
type IconName = ComponentProps<typeof Ionicons>["name"];

const PROVIDERS: Record<Provider, { label: string; icon: IconName }> = {
  google: { label: "Continue with Google", icon: "logo-google" },
  apple: { label: "Continue with Apple", icon: "logo-apple" },
};

// TODO(backend): wire Google / Apple sign-in once the API exposes OAuth for
// sellers (AuthController::socialLogin creates/links a plain user, not a shop).
export const onSocialPress = (provider: Provider) =>
  notifyInfo({
    message: `${PROVIDERS[provider].label.replace("Continue with ", "")} sign-in is coming soon`,
  });

// The four-colour Google "G" (brand colours are fixed by Google's guidelines).
export function GoogleG({ size = 20 }: { size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      accessibilityElementsHidden
    >
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

interface SocialProps {
  provider: Provider;
  onPress?: () => void;
  /** Short label ("Google"), as on the Login board. */
  compact?: boolean;
}

// Full-width white pill, 52px: the Welcome board.
export function SocialPill({ provider, onPress, compact }: SocialProps) {
  const colors = useThemeColors();
  const config = PROVIDERS[provider];

  return (
    <Pressable
      onPress={onPress ?? (() => onSocialPress(provider))}
      accessibilityRole="button"
      accessibilityLabel={config.label}
      style={SHADOWS.field}
      className="h-[52px] flex-row items-center justify-center gap-2.5 rounded-full border border-border bg-field active:opacity-90"
    >
      <View>
        {provider === "google" ? (
          <GoogleG size={20} />
        ) : (
          <Ionicons name={config.icon} size={22} color={colors.foreground} />
        )}
      </View>
      <Text className="font-sans-bold text-[17px]">
        {compact ? config.label.replace("Continue with ", "") : config.label}
      </Text>
    </Pressable>
  );
}

// 56px icon-only round button: the Login board.
export function SocialRound({ provider, onPress }: SocialProps) {
  const colors = useThemeColors();
  const config = PROVIDERS[provider];

  return (
    <Pressable
      onPress={onPress ?? (() => onSocialPress(provider))}
      accessibilityRole="button"
      accessibilityLabel={config.label}
      style={SHADOWS.field}
      className="h-14 w-14 items-center justify-center rounded-full border border-border bg-field active:opacity-90"
    >
      <Ionicons name={config.icon} size={24} color={colors.foreground} />
    </Pressable>
  );
}

interface FingerprintButtonProps {
  onPress: () => void;
  /** 56px next to "Log in" (default) or the 72px hero inside the sheet. */
  large?: boolean;
  disabled?: boolean;
}

// Tinted round fingerprint button: next to "Log in" and inside the unlock sheet.
export function FingerprintButton({
  onPress,
  large,
  disabled,
}: FingerprintButtonProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={
        large ? "Scan fingerprint" : "Log in with fingerprint"
      }
      className={cn(
        "items-center justify-center rounded-full border active:opacity-80",
        large
          ? "h-[72px] w-[72px] border-tint-border bg-tint-border"
          : "h-[52px] w-[52px] border-border bg-field",
        disabled && "opacity-50",
      )}
    >
      <Ionicons
        name={large ? "finger-print" : "shield-checkmark-outline"}
        size={large ? 36 : 22}
        color={large ? colors["brand-text"] : colors.primary}
      />
    </Pressable>
  );
}
