import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BottomSheet } from "~/components/ui/bottom-sheet";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Text } from "~/components/ui/text";
import { useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import type { School } from "../types";

interface SchoolPickerProps {
  schools: School[] | undefined;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  /** Selected school id as a string ("" for none). */
  value: string;
  onChange: (id: string) => void;
  error?: string;
}

// "Your school" on the registration form: a field-like trigger that opens a
// searchable sheet with every active school (all pages of GET /schools).
// Loading, a failed request and an empty list each have their own state.
export function SchoolPicker({
  schools,
  loading,
  failed,
  onRetry,
  value,
  onChange,
  error,
}: SchoolPickerProps) {
  const colors = useThemeColors();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selected = schools?.find((school) => String(school.id) === value);
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!schools) return [];
    return term
      ? schools.filter((school) => school.name.toLowerCase().includes(term))
      : schools;
  }, [schools, search]);

  let body;
  if (loading) {
    body = (
      <View
        className="items-center gap-3 py-8"
        accessibilityLiveRegion="polite"
      >
        <ActivityIndicator color={colors.primary} />
        <Text tone="muted">Loading schools…</Text>
      </View>
    );
  } else if (failed) {
    body = (
      <View className="items-center gap-3 py-6">
        <Text tone="muted" className="text-center">
          We couldn&apos;t load the list of schools. Check your connection and
          try again.
        </Text>
        <Button variant="outline" size="sm" onPress={onRetry}>
          Try again
        </Button>
      </View>
    );
  } else if (!schools || schools.length === 0) {
    body = (
      <Text tone="muted" className="py-8 text-center">
        No schools are open for registration yet. Register as a non-student, or
        contact support.
      </Text>
    );
  } else {
    body = (
      <>
        <Input
          value={search}
          onChangeText={setSearch}
          placeholder="Search schools"
          autoCorrect={false}
          accessibilityLabel="Search schools"
          startAdornment={
            <Ionicons name="search" size={20} color={colors.hint} />
          }
        />
        <ScrollView
          style={{ maxHeight: 360 }}
          keyboardShouldPersistTaps="handled"
        >
          {filtered.length === 0 ? (
            <Text tone="muted" className="py-6 text-center">
              No school matches “{search.trim()}”.
            </Text>
          ) : (
            filtered.map((school) => {
              const active = String(school.id) === value;
              return (
                <Pressable
                  key={school.id}
                  onPress={() => {
                    onChange(String(school.id));
                    setOpen(false);
                    setSearch("");
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  className="min-h-12 flex-row items-center gap-3 border-b border-border py-3"
                >
                  <Text
                    className={cn(
                      "flex-1 font-sans-semibold text-base",
                      active && "text-brand-text",
                    )}
                  >
                    {school.name}
                  </Text>
                  {active ? (
                    <Ionicons
                      name="checkmark"
                      size={18}
                      color={colors.primary}
                    />
                  ) : null}
                </Pressable>
              );
            })
          )}
        </ScrollView>
      </>
    );
  }

  return (
    <View className="gap-1.5">
      <Text className="font-sans-semibold text-sm leading-[18px]">
        Your school
      </Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={
          selected ? `Your school: ${selected.name}` : "Choose your school"
        }
        className={cn(
          "min-h-field flex-row items-center gap-2.5 rounded-field border-[1.5px] bg-field px-4 py-3",
          error ? "border-destructive" : "border-input",
        )}
      >
        <Ionicons name="school-outline" size={20} color={colors.hint} />
        <Text
          className={cn(
            "flex-1 font-sans-medium text-base",
            !selected && "text-hint",
          )}
          numberOfLines={1}
        >
          {selected?.name ??
            (loading ? "Loading schools…" : "Choose your school")}
        </Text>
        <Ionicons
          name="chevron-down"
          size={16}
          color={colors["muted-foreground"]}
        />
      </Pressable>
      {error ? (
        <Text className="font-sans-semibold text-[13px] leading-[18px] text-destructive-text">
          {error}
        </Text>
      ) : null}
      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Choose your school"
        subtitle="Students sell under their school."
      >
        {body}
      </BottomSheet>
    </View>
  );
}
