import { View } from "react-native";
import Animated, {
  FadeInDown,
  useReducedMotion,
} from "react-native-reanimated";
import { Card } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";
import { useCountUp } from "~/components/ui/motion";
import { Text } from "~/components/ui/text";
import { cn } from "~/lib/utils/helpers";
import { formatNaira } from "../format";
import { useSalesStat } from "../hooks";

const CHART_HEIGHT = 92;

interface SalesHeroProps {
  /** Formatted all-time paid sales from shop/info. */
  allTimeSales: string;
}

// Sales card: delivered-order sales for the last 7 days with a bar per day
// (today in orange, the rest tinted) that rise in one after another. The API
// has no previous-period totals, so there is no "+12%" pill; the all-time
// figure sits under the amount instead.
export function SalesHero({ allTimeSales }: SalesHeroProps) {
  const stat = useSalesStat();
  const reduced = useReducedMotion();
  const days = stat.data ?? [];
  const total = days.reduce((sum, day) => sum + day.total, 0);
  const max = Math.max(...days.map((d) => d.total), 0);
  const shownTotal = useCountUp(total);

  return (
    <Card className="gap-2 p-4">
      <Text variant="label" tone="muted">
        Sales, last 7 days
      </Text>
      {stat.isPending ? (
        <Skeleton className="h-10 w-44" />
      ) : (
        <Text
          className="font-sans-bold text-[34px] leading-10"
          accessibilityLabel={`Sales in the last 7 days: ${formatNaira(total)}`}
        >
          {stat.isError ? "—" : formatNaira(Math.round(shownTotal))}
        </Text>
      )}
      <Text variant="meta">All-time sales {allTimeSales}</Text>
      {days.length > 0 ? (
        <View
          accessible
          accessibilityLabel={`Daily sales bar chart for the last ${days.length} days`}
          className="flex-row items-end gap-2 pt-1.5"
          style={{ height: CHART_HEIGHT + 24 }}
        >
          {days.map((day, index) => (
            <Animated.View
              key={day.date}
              entering={
                reduced
                  ? undefined
                  : FadeInDown.delay(250 + index * 70).duration(450)
              }
              className="flex-1 items-center justify-end gap-1.5"
            >
              <View
                className={cn(
                  "w-full rounded-t-md",
                  day.isToday ? "bg-primary" : "bg-tint-deep",
                )}
                style={{
                  height:
                    max > 0 ? Math.max(6, (day.total / max) * CHART_HEIGHT) : 6,
                }}
              />
              <Text
                className={cn(
                  "text-xs leading-4",
                  day.isToday
                    ? "font-sans-bold text-brand-text"
                    : "font-sans-medium text-muted-foreground",
                )}
              >
                {day.label}
              </Text>
            </Animated.View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}
