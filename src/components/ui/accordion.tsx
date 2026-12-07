import { useState } from "react";
import { View, Pressable, LayoutAnimation } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { cn } from "~/lib/utils/helpers";
import { useThemeColors } from "~/lib/colors";

// ─── AccordionItem (self-contained) ──────────────────────────────────────────

interface AccordionItemProps {
  value: string;
  trigger: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
}

// A 52px row with a `divider` hairline: the chevron points down while open
// (foreground) and right while closed (`subtle`). Put items inside a
// <Card className="px-4 py-1"> (the Accordion wrapper does not draw a surface).
export function AccordionItem({
  trigger,
  children,
  defaultOpen = false,
  className,
}: AccordionItemProps) {
  const colors = useThemeColors();
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsOpen((prev) => !prev);
  };

  return (
    <View className={cn("border-b border-divider last:border-b-0", className)}>
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        className="min-h-[52px] flex-row items-center justify-between gap-3 py-2 active:opacity-70"
      >
        <View className="flex-1">{trigger}</View>
        <Ionicons
          name={isOpen ? "chevron-down" : "chevron-forward"}
          size={20}
          color={isOpen ? colors.foreground : colors.subtle}
        />
      </Pressable>

      {isOpen && <View className="pb-4">{children}</View>}
    </View>
  );
}

// ─── Accordion (wrapper) ──────────────────────────────────────────────────────

interface AccordionProps {
  children: React.ReactNode;
  className?: string;
}

export function Accordion({ children, className }: AccordionProps) {
  return <View className={className}>{children}</View>;
}
