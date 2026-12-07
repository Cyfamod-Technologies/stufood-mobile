import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { ZoomIn, useReducedMotion } from "react-native-reanimated";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { PARTICLE_KEYFRAMES, RIPPLE } from "./motion";

type HeroTone = "brand" | "success" | "error";

const TONES: Record<
  HeroTone,
  { ring: string; mid: string; core: string; glow: boolean }
> = {
  brand: {
    ring: "bg-tint",
    mid: "bg-tint-deep",
    core: "bg-primary",
    glow: true,
  },
  success: {
    ring: "bg-success-tint",
    mid: "bg-success-border",
    core: "bg-success",
    glow: false,
  },
  error: {
    ring: "bg-destructive-tint",
    mid: "bg-destructive-border",
    core: "bg-destructive-solid",
    glow: false,
  },
};

interface HeroBadgeProps {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  tone?: HeroTone;
  /** Outer diameter in px; the rings are 100% / 77% / 52% of it. */
  size?: number;
  /** Plays the pop-in (and the confetti for `success`). Off for empty states. */
  animated?: boolean;
  className?: string;
}

// Concentric circles around a white icon on a solid core: the status
// illustration on "check your inbox", "under review", "password reset",
// "suspended" and the empty / error / offline states. With "Reduce motion" on
// it just appears (no pop, no confetti).
export function HeroBadge({
  icon,
  tone = "brand",
  size = 120,
  animated = true,
  className,
}: HeroBadgeProps) {
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const t = TONES[tone];
  const play = animated && !reduced;
  const celebrate = tone === "success" && play;
  const mid = Math.round(size * 0.77);
  const core = Math.round(size * 0.52);

  return (
    <View
      style={{ width: size, height: size }}
      className={cn("items-center justify-center", className)}
    >
      {celebrate ? (
        <>
          <Animated.View
            entering={RIPPLE}
            style={{ width: size, height: size }}
            className={cn("absolute rounded-full", t.ring)}
          />
          {PARTICLE_KEYFRAMES.map((keyframe, index) => (
            <Animated.View
              key={index}
              entering={keyframe}
              className={cn(
                "absolute rounded-full",
                index % 3 === 0 ? "bg-primary" : "bg-success",
                index % 2 === 0 ? "h-2 w-2" : "h-1.5 w-1.5",
              )}
            />
          ))}
        </>
      ) : null}
      <Animated.View
        entering={play ? ZoomIn.springify().damping(12) : undefined}
        style={{ width: size, height: size }}
        className={cn("items-center justify-center rounded-full", t.ring)}
      >
        <View
          style={{ width: mid, height: mid }}
          className={cn("items-center justify-center rounded-full", t.mid)}
        >
          <Animated.View
            entering={
              play ? ZoomIn.delay(220).springify().damping(8) : undefined
            }
            style={[
              { width: core, height: core },
              t.glow ? SHADOWS.button : undefined,
            ]}
            className={cn("items-center justify-center rounded-full", t.core)}
          >
            <Ionicons
              name={icon}
              size={Math.round(size * 0.26)}
              color={colors["primary-foreground"]}
            />
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}
