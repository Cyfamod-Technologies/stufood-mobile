import { Image, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { Text } from "~/components/ui/text";

type UploadState = "empty" | "uploading" | "done" | "error";

interface UploadTileProps {
  state: UploadState;
  /** Local or remote image shown once `done` (and behind the check). */
  uri?: string | null;
  /** 0-100, for `uploading`. */
  progress?: number;
  /** Empty-state caption; defaults to "Add photo". */
  label?: string;
  onPress?: () => void;
  className?: string;
}

// Image upload tile (documents, shop banner, dish photo): 140x110, 14px radius.
// empty = dashed outline with a camera and "Add photo"; uploading = tint with a
// percent and a progress bar; done = the picture with a green check; error =
// destructive tint with "Tap to retry". The whole tile is the touch target.
export function UploadTile({
  state,
  uri,
  progress = 0,
  label = "Add photo",
  onPress,
  className,
}: UploadTileProps) {
  const colors = useThemeColors();
  const pct = Math.round(Math.min(100, Math.max(0, progress)));

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress || state === "uploading"}
      accessibilityRole="button"
      accessibilityLabel={
        state === "uploading"
          ? `Uploading ${pct} percent`
          : state === "done"
            ? "Photo added. Tap to change"
            : state === "error"
              ? "Upload failed. Tap to retry"
              : label
      }
      className={cn(
        "h-[110px] w-[140px] items-center justify-center gap-1.5 overflow-hidden rounded-field border-[1.5px]",
        state === "empty" && "border-dashed border-border-strong bg-field",
        state === "uploading" && "border-tint-border bg-tint",
        state === "done" && "border-card-border bg-muted",
        state === "error" && "border-destructive-border bg-destructive-tint",
        className,
      )}
    >
      {state === "empty" ? (
        <>
          <Ionicons
            name="camera-outline"
            size={24}
            color={colors["muted-foreground"]}
          />
          <Text className="font-sans-semibold text-meta text-brand-text">
            {label}
          </Text>
        </>
      ) : null}
      {state === "uploading" ? (
        <>
          <Text className="font-sans-semibold text-meta text-brand-text">
            Uploading {pct}%
          </Text>
          <View className="h-1.5 w-[100px] overflow-hidden rounded-full bg-tint-deep">
            <View
              style={{ width: `${pct}%` }}
              className="h-1.5 rounded-full bg-primary"
            />
          </View>
        </>
      ) : null}
      {state === "done" ? (
        <>
          {uri ? (
            <Image
              source={{ uri }}
              resizeMode="cover"
              className="absolute inset-0 h-full w-full"
            />
          ) : null}
          <View className="absolute right-2 top-2 h-[26px] w-[26px] items-center justify-center rounded-full bg-success">
            <Ionicons
              name="checkmark"
              size={16}
              color={colors["primary-foreground"]}
            />
          </View>
        </>
      ) : null}
      {state === "error" ? (
        <>
          <Ionicons
            name="alert-circle-outline"
            size={24}
            color={colors["destructive-text"]}
          />
          <Text className="font-sans-semibold text-meta text-destructive-text">
            Tap to retry
          </Text>
        </>
      ) : null}
    </Pressable>
  );
}
