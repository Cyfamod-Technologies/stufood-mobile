import { useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Avatar } from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import { Card } from "~/components/ui/card";
import { EmptyState } from "~/components/ui/empty-state";
import { SectionHeader } from "~/components/ui/section-header";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { Toggle } from "~/components/ui/toggle";
import { useRiderProfile } from "~/features/rider-account/hooks";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { DeliveryCard } from "../components/delivery-card";
import { useSeenAssignments } from "../seen-store";
import { assignmentCopy, foodFirst } from "../utils";
import { useDashboard, useDeliveries } from "../hooks";
import type { DeliveryItem } from "../types";

function greeting() {
  const hour = new Date().getHours();
  return hour < 12
    ? "Good morning"
    : hour < 17
      ? "Good afternoon"
      : "Good evening";
}

function StatTile({ value, label }: { value: number; label: string }) {
  return (
    <Card className="min-h-[72px] flex-1 justify-between gap-1 p-3">
      <Text className="font-sans-extrabold text-[22px] leading-7">{value}</Text>
      <Text variant="meta" className="text-xs leading-4">
        {label}
      </Text>
    </Card>
  );
}

// "New delivery · Food · Hot · 2 bags": raised on Home for an assignment the
// rider has not opened yet. Opening it (or the card in the list) clears it.
function AssignmentAlert({ item }: { item: DeliveryItem }) {
  const colors = useThemeColors();
  const markSeen = useSeenAssignments((s) => s.markSeen);
  const copy = assignmentCopy(item);
  return (
    <Pressable
      onPress={() => {
        markSeen(item.id);
        router.push({
          pathname: "/(tabs)/home/delivery/[id]",
          params: { id: String(item.id) },
        });
      }}
      accessibilityRole="button"
      accessibilityLabel={`${copy.title}. ${copy.subtitle}`}
      style={SHADOWS.raised}
      className="flex-row items-center gap-3 rounded-card border border-primary bg-card px-3.5 py-3 active:opacity-90"
    >
      <View className="h-11 w-11 items-center justify-center rounded-tile bg-primary">
        <Ionicons
          name="notifications"
          size={22}
          color={colors["primary-foreground"]}
        />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-[15px] leading-5">
          {copy.title}
        </Text>
        <Text variant="meta" numberOfLines={1}>
          {copy.subtitle}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.subtle} />
    </Pressable>
  );
}

// Rider Home board: avatar, greeting and the Online switch; the dark "Earned today" card;
// four counters (Assigned, Picked up, On the way, Done); cash collected today;
// and the active deliveries. A rider whose application is pending is sent to
// the "under review" screen instead.
export function RiderHomeScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  // TODO(backend): persist availability (PATCH /delivery-boy/availability); for
  // now it only lives for the session.
  const [online, setOnline] = useState(true);
  const profile = useRiderProfile();
  const dashboard = useDashboard();
  const assigned = useDeliveries("assigned");
  const picked = useDeliveries("picked_up");
  const onTheWay = useDeliveries("on_the_way");

  const pending = profile.data?.status === "pending";
  useEffect(() => {
    if (pending) router.replace("/rider-setup/review");
  }, [pending]);

  const summary = dashboard.data;
  // On the way and picked up come first; waiting assignments follow with food
  // ahead of products.
  const active = [
    ...(onTheWay.data ?? []),
    ...(picked.data ?? []),
    ...foodFirst(assigned.data ?? []),
  ];
  const seen = useSeenAssignments();
  const fresh = (assigned.data ?? []).find((d) => !seen.ids.includes(d.id));
  useEffect(() => {
    void seen.hydrate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const loading = dashboard.isLoading || assigned.isLoading;
  const refresh = () => {
    void dashboard.refetch();
    void assigned.refetch();
    void picked.refetch();
    void onTheWay.refetch();
  };

  return (
    <ScrollView
      className="flex-1 bg-transparent"
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: 24,
        paddingHorizontal: 20,
        gap: 16,
      }}
      refreshControl={
        <RefreshControl
          refreshing={dashboard.isRefetching && !loading}
          onRefresh={refresh}
        />
      }
    >
      <View className="flex-row items-center gap-3">
        <Avatar
          src={profile.data?.avatar}
          name={profile.data?.name}
          size="lg"
        />
        <View className="min-w-0 flex-1">
          <Text variant="meta" className="text-[13px]">
            {greeting()}
          </Text>
          <Text
            variant="heading"
            numberOfLines={1}
            className="text-xl leading-6"
          >
            {profile.data?.name.split(" ")[0] ?? ""}
          </Text>
        </View>
        <Badge
          label={online ? "Online" : "Offline"}
          variant={online ? "success" : "neutral"}
        />
        <Toggle
          value={online}
          onValueChange={setOnline}
          label="Available for deliveries"
        />
      </View>

      {fresh && seen.hydrated ? <AssignmentAlert item={fresh} /> : null}

      {loading ? (
        <View className="gap-3">
          <Skeleton className="h-32 rounded-card" />
          <Skeleton className="h-20 rounded-card" />
          <Skeleton className="h-36 rounded-card" />
        </View>
      ) : dashboard.isError || !summary ? (
        <EmptyState
          kind="error"
          icon="cloud-offline-outline"
          title="Couldn't load your deliveries"
          message="Check your connection and try again."
          actionLabel="Retry"
          onAction={refresh}
        />
      ) : (
        <>
          <View className="gap-1 rounded-card bg-foreground p-5">
            <Text className="font-sans-semibold text-[13px] text-subtle">
              Earned today
            </Text>
            <Text className="font-sans-extrabold text-[38px] leading-[46px] text-background">
              {summary.today_earning}
            </Text>
            <View className="flex-row gap-4">
              <Text className="font-sans-medium text-[13px] text-subtle">{`Yesterday ${summary.yesterday_earning}`}</Text>
              <Text className="font-sans-medium text-[13px] text-subtle">{`Total ${summary.total_earning.replace(".00", "")}`}</Text>
            </View>
          </View>

          <View className="flex-row gap-2.5">
            <StatTile value={summary.assigned} label="Assigned" />
            <StatTile value={summary.picked} label="Picked up" />
            <StatTile value={summary.on_the_way} label="On the way" />
            <StatTile value={summary.completed_delivery} label="Done" />
          </View>

          <Card className="flex-row items-center gap-3 p-3.5">
            <View className="h-10 w-10 items-center justify-center rounded-tile bg-tint">
              <Ionicons
                name="cash-outline"
                size={20}
                color={colors["brand-text"]}
              />
            </View>
            <View className="min-w-0 flex-1">
              <Text variant="meta" className="text-xs">
                Cash collected today
              </Text>
              <Text className="font-sans-extrabold text-lg">
                {summary.today_collection}
              </Text>
            </View>
            <Pressable
              onPress={() => router.push("/(tabs)/earnings")}
              accessibilityRole="button"
              className="min-h-11 justify-center"
            >
              <Text className="font-sans-bold text-[13px] text-brand-text underline">
                Details
              </Text>
            </Pressable>
          </Card>

          <View className="gap-3">
            <SectionHeader
              title="Active deliveries"
              actionLabel="See all"
              onAction={() => router.push("/(tabs)/deliveries")}
            />
            {active.length === 0 ? (
              <EmptyState
                icon="bicycle-outline"
                title="No active deliveries"
                message="New deliveries are assigned to you by the team. You will get a notification."
              />
            ) : (
              active.slice(0, 3).map((item) => (
                <DeliveryCard
                  key={item.id}
                  item={item}
                  onPress={() =>
                    router.push({
                      pathname: "/(tabs)/home/delivery/[id]",
                      params: { id: String(item.id) },
                    })
                  }
                />
              ))
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}
