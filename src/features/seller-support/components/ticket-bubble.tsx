import { Image, View } from "react-native";
import { Text } from "~/components/ui/text";
import { cn } from "~/lib/utils/helpers";
import type { TicketMessage } from "../types";
import { formatMessageTime } from "../utils";

// Seller messages sit right on the brand tint, Stuqet support sits left on
// white (Ticket board). Photos show under the text.
export function TicketBubble({ message }: { message: TicketMessage }) {
  const mine = !message.from_support;
  const sender = mine ? null : (message.sender_name ?? "Stufood support");
  const time = formatMessageTime(message.created_at);

  return (
    <View
      className={cn(
        "max-w-[290px] gap-1",
        mine ? "items-end self-end" : "self-start",
      )}
    >
      <View
        className={cn(
          "gap-2 rounded-[18px] px-3.5 py-2.5",
          mine
            ? "rounded-br-[4px] bg-primary"
            : "rounded-bl-[4px] bg-secondary",
        )}
      >
        {message.body ? (
          <Text
            className={cn(
              "text-[15px] leading-5",
              mine
                ? "font-sans-semibold text-primary-foreground"
                : "text-foreground",
            )}
          >
            {message.body}
          </Text>
        ) : null}
        {message.attachments.map((uri) => (
          <Image
            key={uri}
            source={{ uri }}
            resizeMode="cover"
            accessibilityLabel="Attached photo"
            className="h-40 w-full rounded-card bg-muted"
          />
        ))}
      </View>
      <Text variant="caption" className="font-sans-semibold">
        {sender ? `${sender} · ${time}` : time}
      </Text>
    </View>
  );
}
