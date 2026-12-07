import { View } from "react-native";
import { formatCountdown, useCountdown } from "~/components/ui/countdown-timer";
import { Text } from "~/components/ui/text";
import { cn } from "~/lib/utils/helpers";
import { WARN_SECONDS } from "../constants";

// "08:42" in an amber pill: the time left to answer a plate request, for rows
// that have no room for the 64px ring. Turns red-amber in the last minute.
export function CountdownPill({ endsAt }: { endsAt: number }) {
  const left = useCountdown(endsAt);
  const warn = left <= WARN_SECONDS;

  return (
    <View
      accessibilityRole="timer"
      accessibilityLabel={`${formatCountdown(left)} left`}
      className={cn(
        "rounded-full px-2.5 py-1",
        warn ? "bg-destructive-tint" : "bg-warning-tint",
      )}
    >
      <Text
        className={cn(
          "font-sans-bold text-sm",
          warn ? "text-destructive-text" : "text-warning-text",
        )}
      >
        {formatCountdown(left)}
      </Text>
    </View>
  );
}
