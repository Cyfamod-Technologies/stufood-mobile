import { Pressable, View } from "react-native";
import { Text } from "~/components/ui/text";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";

interface PillTabOption<T extends string> {
  label: string;
  value: T;
}

interface PillTabsProps<T extends string> {
  options: PillTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

// Shadow of the active segment (was the `shadow-sm` class).
const ACTIVE_SHADOW = {
  ...SHADOWS.field,
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.12,
  shadowRadius: 3,
  elevation: 1,
};

// The Email | Phone switch from the login and forgot-password boards: a 48px
// pill track with a white active segment. (The shared SegmentedControl uses a
// 14px radius, so the auth screens use this one.)
export function PillTabs<T extends string>({
  options,
  value,
  onChange,
}: PillTabsProps<T>) {
  const colors = useThemeColors();
  return (
    <View className="h-12 flex-row gap-1 rounded-full bg-secondary p-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            // The active look (white fill + shadow) goes in `style` and the
            // className never changes. NativeWind remounts a component whose
            // className gains new style features after the first render, and
            // in dev that upgrade warning throws "Couldn't find a
            // LinkingContext context" and blanks the screen.
            style={
              active
                ? { backgroundColor: colors.card, ...ACTIVE_SHADOW }
                : undefined
            }
            className="flex-1 items-center justify-center rounded-full"
          >
            <Text
              className={cn(
                "text-[15px]",
                active
                  ? "font-sans-bold text-foreground"
                  : "font-sans-semibold text-muted-foreground",
              )}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
