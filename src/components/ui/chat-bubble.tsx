import { View } from "react-native";
import { cn } from "~/lib/utils/helpers";
import { Text } from "~/components/ui/text";

interface ChatBubbleProps {
  text: string;
  /** Sent by me (orange, right) or received (neutral, left). */
  mine?: boolean;
  /** "12:44" under the bubble. */
  time?: string;
}

// One chat message: an 18px-radius bubble with a 4px tail corner, max 78% wide.
// Mine = orange with white text, theirs = the neutral track with ink text; the
// time sits under it in 12px muted. Lay bubbles out in a column with 8px gaps.
export function ChatBubble({ text, mine, time }: ChatBubbleProps) {
  return (
    <View
      className={cn(
        "max-w-[78%] gap-0.5",
        mine ? "items-end self-end" : "self-start",
      )}
    >
      <View
        className={cn(
          "rounded-[18px] px-3.5 py-2.5",
          mine
            ? "rounded-br-[4px] bg-primary"
            : "rounded-bl-[4px] bg-secondary",
        )}
      >
        <Text
          className={cn(
            "text-[15px] leading-5",
            mine
              ? "font-sans-semibold text-primary-foreground"
              : "text-foreground",
          )}
        >
          {text}
        </Text>
      </View>
      {time ? <Text variant="caption">{time}</Text> : null}
    </View>
  );
}
