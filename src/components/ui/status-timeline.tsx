import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { Text } from "~/components/ui/text";

export interface TimelineStep {
  title: string;
  /** Time or short status under the title ("12:41", "Arriving in 12 min"). */
  subtitle?: string;
}

interface StatusTimelineProps {
  steps: TimelineStep[];
  /** 0-based index of the current step; earlier steps are done. Use `steps.length` for all done. */
  current: number;
  className?: string;
}

// Vertical stepper for order and delivery progress (Confirmed → Picked up → On
// the way → Delivered). Done steps are orange dots with a check, the current
// one an orange dot with a tint-deep halo, upcoming ones an empty ring; the
// connector fills orange up to the current step. Every state pairs colour with
// an icon or weight, never colour alone.
export function StatusTimeline({
  steps,
  current,
  className,
}: StatusTimelineProps) {
  const colors = useThemeColors();

  return (
    <View accessibilityRole="list" className={className}>
      {steps.map((step, i) => {
        const done = i < current;
        const on = i === current;
        const last = i === steps.length - 1;
        return (
          <View
            key={`${step.title}-${i}`}
            accessible
            accessibilityLabel={`${step.title}${step.subtitle ? `, ${step.subtitle}` : ""}, ${done ? "done" : on ? "current" : "upcoming"}`}
            className="min-h-14 flex-row gap-3.5"
          >
            <View className="items-center">
              {on ? (
                <View className="-m-[5px] h-[34px] w-[34px] items-center justify-center rounded-full bg-tint-deep">
                  <View className="h-6 w-6 rounded-full bg-primary" />
                </View>
              ) : (
                <View
                  className={cn(
                    "h-6 w-6 items-center justify-center rounded-full",
                    done
                      ? "bg-primary"
                      : "border-[1.5px] border-border-strong bg-field",
                  )}
                >
                  {done ? (
                    <Ionicons
                      name="checkmark"
                      size={14}
                      color={colors["primary-foreground"]}
                    />
                  ) : null}
                </View>
              )}
              {!last ? (
                <View
                  className={cn(
                    "my-0.5 w-0.5 flex-1",
                    done ? "bg-primary" : "bg-border",
                  )}
                />
              ) : null}
            </View>
            <View className="flex-1 pb-3.5">
              <Text
                className={cn(
                  "text-[15px] leading-5",
                  done || on
                    ? "font-sans-bold text-foreground"
                    : "font-sans-medium text-muted-foreground",
                )}
              >
                {step.title}
              </Text>
              {step.subtitle ? (
                <Text variant="meta">{step.subtitle}</Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
