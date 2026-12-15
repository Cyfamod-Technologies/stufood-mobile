import { cva, type VariantProps } from "class-variance-authority";
import { useRef, useState, type ComponentRef } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  FlatList,
  TextInput,
  type LayoutRectangle,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { cn } from "~/lib/utils/helpers";
import { useThemeColors } from "~/lib/colors";

export interface SelectOption {
  label: string;
  value: string;
}

const selectTriggerVariants = cva(
  "flex-row items-center justify-between min-h-field rounded-field border-[1.5px] px-4 py-3",
  {
    variants: {
      variant: {
        default: "border-input bg-field",
        auth: "border-input bg-field",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

const selectValueTextVariants = cva("flex-1 font-sans-medium text-base", {
  variants: {
    variant: {
      default: "",
      auth: "text-foreground",
    },
    tone: {
      selected: "",
      placeholder: "text-hint",
    },
  },
  defaultVariants: {
    variant: "default",
    tone: "placeholder",
  },
});

const selectDropdownVariants = cva("overflow-hidden rounded-field border", {
  variants: {
    variant: {
      default: "border-border bg-card",
      auth: "border-border bg-card",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export type SelectVariantProps = VariantProps<typeof selectTriggerVariants>;

interface SelectProps extends SelectVariantProps {
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  label?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
  /** Shows a filter field above the list (for long lists such as states). */
  searchable?: boolean;
  /** Shown in the open list when there are no options at all. */
  emptyText?: string;
}

const DROPDOWN_MAX_HEIGHT = 260;
const SEARCH_HEIGHT = 48;
const ITEM_HEIGHT = 44;
const SCREEN_PADDING = 16;

export function Select({
  value,
  onValueChange,
  options,
  placeholder = "Select an option",
  variant,
  label,
  error,
  disabled,
  className,
  searchable,
  emptyText = "No options available",
}: SelectProps) {
  const colors = useThemeColors();
  const [open, setOpen] = useState(false);
  const [layout, setLayout] = useState<
    (LayoutRectangle & { pageY: number; pageX: number }) | null
  >(null);
  const triggerRef = useRef<ComponentRef<typeof View>>(null);
  const { height: screenHeight, width: screenWidth } = useWindowDimensions();

  const [query, setQuery] = useState("");

  const selected = options.find((o) => o.value === value);
  const needle = query.trim().toLowerCase();
  const visible =
    searchable && needle
      ? options.filter((o) => o.label.toLowerCase().includes(needle))
      : options;
  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const openDropdown = () => {
    if (disabled) return;
    triggerRef.current?.measure((_x, _y, width, height, pageX, pageY) => {
      setLayout({ x: pageX, y: pageY, width, height, pageX, pageY });
      setQuery("");
      setOpen(true);
    });
  };

  const dropdownHeight = Math.min(
    Math.max(options.length, 1) * ITEM_HEIGHT +
      (searchable ? SEARCH_HEIGHT : 0),
    DROPDOWN_MAX_HEIGHT,
  );
  const spaceBelow = layout
    ? screenHeight - layout.pageY - layout.height - SCREEN_PADDING
    : 0;
  const spaceAbove = layout ? layout.pageY - SCREEN_PADDING : 0;
  const openUpward = spaceBelow < dropdownHeight && spaceAbove > spaceBelow;

  const dropdownTop = layout
    ? openUpward
      ? layout.pageY - dropdownHeight - 4
      : layout.pageY + layout.height - 12
    : 0;

  const dropdownLeft = layout
    ? Math.min(layout.pageX, screenWidth - layout.width - SCREEN_PADDING)
    : 0;

  return (
    <>
      <View className={cn("gap-1.5", className)}>
        {label && (
          <Text className="font-sans-semibold text-label text-foreground">
            {label}
          </Text>
        )}
        <View ref={triggerRef} collapsable={false}>
          <Pressable
            onPress={openDropdown}
            className={cn(
              selectTriggerVariants({ variant }),
              disabled && "opacity-50",
              open && "border-primary",
              error && "border-destructive",
            )}
          >
            <Text
              className={cn(
                selectValueTextVariants({
                  variant,
                  tone: selected ? "selected" : "placeholder",
                }),
                selected &&
                  (variant === "auth" ? "text-foreground" : "text-foreground"),
              )}
            >
              {selected?.label ?? placeholder}
            </Text>
            <Ionicons
              name={open ? "chevron-up" : "chevron-down"}
              size={16}
              color={colors["muted-foreground"]}
            />
          </Pressable>
        </View>
        {error && (
          // Same error line as Input (icon + text), so a form's errors match.
          <View className="flex-row items-center gap-1">
            <Ionicons
              name="alert-circle"
              size={14}
              color={colors["destructive-text"]}
            />
            <Text className="flex-1 font-sans-semibold text-[13px] leading-[18px] text-destructive-text">
              {error}
            </Text>
          </View>
        )}
      </View>

      <Modal
        visible={open}
        transparent
        animationType="none"
        onRequestClose={close}
      >
        {/* Full-screen dismiss layer */}
        <Pressable className="flex-1" onPress={close}>
          {/* Dropdown card — stop propagation so tapping inside doesn't close */}
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className={selectDropdownVariants({ variant })}
            style={{
              position: "absolute",
              top: dropdownTop,
              left: dropdownLeft,
              width: layout?.width ?? 200,
              maxHeight: DROPDOWN_MAX_HEIGHT,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.15,
              shadowRadius: 12,
              elevation: 8,
            }}
          >
            {searchable ? (
              <View
                style={{ height: SEARCH_HEIGHT }}
                className="flex-row items-center gap-2 border-b border-border px-3"
              >
                <Ionicons
                  name="search"
                  size={16}
                  color={colors["muted-foreground"]}
                />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search"
                  placeholderTextColor={colors.hint}
                  autoCorrect={false}
                  autoCapitalize="none"
                  accessibilityLabel={`Search ${label ?? "options"}`}
                  className="flex-1 font-sans-medium text-base text-foreground"
                />
              </View>
            ) : null}
            <FlatList
              data={visible}
              ListEmptyComponent={
                <View
                  style={{ minHeight: ITEM_HEIGHT }}
                  className="items-center justify-center px-3 py-3"
                >
                  <Text className="text-center font-sans-medium text-[14px] text-muted-foreground">
                    {options.length === 0 ? emptyText : "No matches"}
                  </Text>
                </View>
              }
              keyExtractor={(item) => item.value}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onValueChange(item.value);
                      close();
                    }}
                    style={{ height: ITEM_HEIGHT }}
                    className="active:bg-muted/30 flex-row items-center justify-between px-3"
                  >
                    <Text
                      className={cn(
                        "flex-1 font-sans-medium text-base",
                        isSelected
                          ? "font-sans-bold text-brand-text"
                          : "text-foreground",
                      )}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                    {isSelected && (
                      <Ionicons
                        name="checkmark"
                        size={15}
                        color={colors.primary}
                      />
                    )}
                  </Pressable>
                );
              }}
              ItemSeparatorComponent={() => (
                <View
                  style={{
                    height: 1,
                    backgroundColor: colors.border,
                    opacity: 0.5,
                    marginHorizontal: 8,
                  }}
                />
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
