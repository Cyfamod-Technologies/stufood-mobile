import { useEffect, useState } from "react";
import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useThemeColors } from "~/lib/colors";
import { Text } from "~/components/ui/text";

const SIZE = 64;
const STROKE = 6;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** `mm:ss` for a number of seconds (clamped at 0). */
export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

/**
 * Seconds left until `endsAt` (ms timestamp or Date), ticking once a second.
 * Calls `onExpire` once when it reaches 0.
 */
export function useCountdown(
  endsAt: number | Date,
  onExpire?: () => void,
): number {
  const end = typeof endsAt === "number" ? endsAt : endsAt.getTime();
  const [left, setLeft] = useState(() =>
    Math.max(0, Math.ceil((end - Date.now()) / 1000)),
  );

  useEffect(() => {
    let fired = false;
    const tick = () => {
      const next = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(next);
      if (next === 0 && !fired) {
        fired = true;
        onExpire?.();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
    // `onExpire` is read at fire time; a new function must not restart the timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [end]);

  return left;
}

interface CountdownTimerProps {
  /** When the window closes. */
  endsAt: number | Date;
  /** Length of the whole window in seconds (the ring's full circle). */
  totalSeconds: number;
  /** The ring and digits turn amber at or below this many seconds. Default 60. */
  warnAtSeconds?: number;
  onExpire?: () => void;
}

// 64px ring with the time left as mm:ss in the middle (vendor "accept this
// plate" window, customer "pay within 10 minutes"). Orange while there is time,
// amber in the last minute. The ring jumps once a second and never animates, so
// it needs no reduced-motion fallback; the digits are tabular so they don't
// jitter.
export function CountdownTimer({
  endsAt,
  totalSeconds,
  warnAtSeconds = 60,
  onExpire,
}: CountdownTimerProps) {
  const colors = useThemeColors();
  const left = useCountdown(endsAt, onExpire);
  const warn = left <= warnAtSeconds;
  const progress = Math.min(1, Math.max(0, left / totalSeconds));
  const stroke = warn ? colors.warning : colors.primary;

  return (
    <View
      accessibilityRole="timer"
      accessibilityLabel={`${formatCountdown(left)} left`}
      style={{ width: SIZE, height: SIZE }}
      className="items-center justify-center"
    >
      <Svg
        width={SIZE}
        height={SIZE}
        style={{ transform: [{ rotate: "-90deg" }] }}
      >
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke={colors.skeleton}
          strokeWidth={STROKE}
          fill="none"
        />
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke={stroke}
          strokeWidth={STROKE}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
        />
      </Svg>
      <View className="absolute inset-0 items-center justify-center">
        <Text
          className={
            warn
              ? "font-sans-bold text-label text-warning-text"
              : "font-sans-bold text-label"
          }
        >
          {formatCountdown(left)}
        </Text>
      </View>
    </View>
  );
}
