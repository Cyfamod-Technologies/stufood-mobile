import { ScrollView } from "react-native";
import { Chip } from "~/components/ui/chip";

interface FilterChipsProps<T extends string> {
  options: {
    value: T;
    label: string;
    icon?: React.ComponentProps<typeof Chip>["icon"];
  }[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
}

// Horizontal filter chips (order status filters, notification categories).
// Bleeds to the screen edges inside a 20px-padded screen.
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: FilterChipsProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={accessibilityLabel}
      className="-mx-5 flex-grow-0"
      contentContainerClassName="gap-2 px-5"
    >
      {options.map((option) => (
        <Chip
          key={option.value || "all"}
          label={option.label}
          icon={option.icon}
          selected={option.value === value}
          onPress={() => onChange(option.value)}
        />
      ))}
    </ScrollView>
  );
}
