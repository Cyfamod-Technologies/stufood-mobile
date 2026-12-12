import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { OtpInput } from "~/components/ui/otp-input";
import { Text } from "~/components/ui/text";
import { CODE_RESEND_SECONDS, RESET_CODE_LENGTH } from "../constants";

interface CodeEntryProps {
  value: string;
  onChange: (value: string) => void;
  /** Called with the full code once the last digit is typed. */
  onComplete: (value: string) => void;
  /** Server message for a wrong / expired code (422 on `code`). */
  error: string | null;
  onResend: () => void;
  resending: boolean;
  /**
   * Changes whenever a code was (re)sent, which restarts the resend
   * countdown. The backend refuses a new code within 60 seconds.
   */
  sentKey: string | number;
  disabled?: boolean;
}

// The 6-digit code field of the vendor email checks (Confirm email, Verify
// your account): label, boxes, the server's error and "Resend code" with a
// countdown that matches the backend's 60-second limit.
export function CodeEntry({
  value,
  onChange,
  onComplete,
  error,
  onResend,
  resending,
  sentKey,
  disabled,
}: CodeEntryProps) {
  const [secondsLeft, setSecondsLeft] = useState(CODE_RESEND_SECONDS);
  const [countedKey, setCountedKey] = useState(sentKey);

  // A new code was sent: restart the countdown (state adjusted while
  // rendering, as React recommends over an effect).
  if (countedKey !== sentKey) {
    setCountedKey(sentKey);
    setSecondsLeft(CODE_RESEND_SECONDS);
  }

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const waiting = secondsLeft > 0;

  return (
    <View className="gap-2.5">
      <Text className="font-sans-semibold text-sm leading-[18px]">
        Verification code
      </Text>
      <OtpInput
        value={value}
        onChange={onChange}
        length={RESET_CODE_LENGTH}
        error={Boolean(error)}
        onComplete={onComplete}
      />
      {error ? (
        <Text
          variant="caption"
          tone="error"
          className="font-sans-medium"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : null}
      <View className="flex-row flex-wrap items-center">
        <Text tone="muted" className="font-sans-medium text-[15px]">
          Didn&apos;t get a code?{" "}
        </Text>
        {waiting ? (
          <Text
            tone="muted"
            className="min-h-11 py-3 font-sans-semibold text-[15px]"
            accessibilityLiveRegion="polite"
          >
            Resend in {secondsLeft}s
          </Text>
        ) : (
          <Pressable
            disabled={resending || disabled}
            onPress={onResend}
            accessibilityRole="button"
            className="min-h-11 justify-center"
          >
            <Text className="font-sans-bold text-[15px] text-brand-text underline">
              {resending ? "Sending..." : "Resend code"}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
