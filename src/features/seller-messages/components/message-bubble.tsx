import { View } from "react-native";
import { Text } from "~/components/ui/text";
import { cn } from "~/lib/utils/helpers";
import type { ChatMessage } from "../types";
import { clockTime } from "../utils";

interface MessageBubbleProps {
  message: ChatMessage;
  customerName: string;
}

// Customer bubbles sit left on the neutral track; the seller's sit right in orange.
export function MessageBubble({ message, customerName }: MessageBubbleProps) {
  const { mine } = message;
  const time = message.pending ? "Sending…" : clockTime(message.createdAt);

  return (
    <View
      className={cn(
        "max-w-[80%] gap-1",
        mine ? "items-end self-end" : "self-start",
      )}
    >
      <View
        className={cn(
          "rounded-[18px] px-3.5 py-2.5",
          mine
            ? "rounded-br-[4px] bg-primary"
            : "rounded-bl-[4px] bg-secondary",
          message.pending && "opacity-70",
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
          {message.text}
        </Text>
      </View>
      <Text variant="caption" className="font-sans-semibold">
        {mine ? "You" : customerName}
        {time ? ` · ${time}` : ""}
      </Text>
    </View>
  );
}
