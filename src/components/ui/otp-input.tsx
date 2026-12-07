import { useRef, useState, type ComponentRef } from "react";
import { Pressable, TextInput, View } from "react-native";
import { cn } from "~/lib/utils/helpers";
import { Text } from "~/components/ui/text";

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  error?: boolean;
  /** Called once the last digit is entered. */
  onComplete?: (value: string) => void;
}

// One hidden TextInput drives N display boxes (56px tall, 14px radius, 22px
// bold digit), so paste, autofill (`one-time-code`) and the number pad all work
// as a single field. Active box = brand border + 4px tint-deep ring; filled
// boxes use the strong border; an error turns every box destructive.
export function OtpInput({
  value,
  onChange,
  length = 6,
  error,
  onComplete,
}: OtpInputProps) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);

  const handleChange = (text: string) => {
    const next = text.replace(/\D/g, "").slice(0, length);
    onChange(next);
    if (next.length === length) onComplete?.(next);
  };

  return (
    <Pressable onPress={() => inputRef.current?.focus()}>
      <View className="flex-row justify-between gap-2">
        {Array.from({ length }, (_, i) => {
          const active = focused && i === Math.min(value.length, length - 1);
          return (
            <View
              key={i}
              className={cn(
                "h-14 flex-1 items-center justify-center rounded-field border-[1.5px]",
                error
                  ? "border-destructive bg-destructive-tint"
                  : active
                    ? "border-primary bg-field"
                    : value[i]
                      ? "border-border-strong bg-field"
                      : "border-border bg-field",
              )}
            >
              {active && !error ? (
                <View
                  pointerEvents="none"
                  className="absolute -inset-1 rounded-[18px] border-4 border-tint-deep"
                />
              ) : null}
              <Text variant="title">{value[i] ?? ""}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={length}
        caretHidden
        accessibilityLabel="Verification code"
        className="absolute h-full w-full opacity-0"
      />
    </Pressable>
  );
}
