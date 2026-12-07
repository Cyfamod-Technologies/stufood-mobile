import { View } from "react-native";
import { HandlingTag } from "~/components/ui/handling-tag";
import { Text } from "~/components/ui/text";
import type { HandlingTag as Tag } from "../types";
import { topHandlingTags } from "../utils";

// The strip pinned under the header while a delivery is on the way: "CARRYING"
// and the most important handling tags, so the rider never has to scroll back
// to remember how to carry it.
export function HandlingStrip({ tags }: { tags: Tag[] }) {
  const shown = topHandlingTags(tags, 3);
  if (shown.length === 0) return null;
  return (
    <View
      accessibilityRole="summary"
      accessibilityLabel={`Carrying: ${shown.join(", ")}`}
      className="flex-row flex-wrap items-center gap-2 border-b border-card-border bg-card px-4 py-2"
    >
      <Text className="font-sans-bold text-caption tracking-[0.7px] text-muted-foreground">
        CARRYING
      </Text>
      {shown.map((tag) => (
        <HandlingTag key={tag} tag={tag} />
      ))}
    </View>
  );
}
