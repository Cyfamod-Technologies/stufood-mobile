import { Ionicons } from "@expo/vector-icons";
import { BalanceCard as BalanceSurface } from "~/components/ui/balance-card";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";
import { useCountUp } from "~/components/ui/motion";
import { Text } from "~/components/ui/text";
import { useThemeColors } from "~/lib/colors";
import { formatLike, parseMoney, tidyMoney } from "../utils";

interface BalanceCardProps {
  /** Formatted `admin_to_pay`, undefined while loading. */
  balance?: string;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  onWithdraw: () => void;
}

// The dark balance card of the design system (shared BalanceCard surface) with
// the count-up amount and the Withdraw button. While loading the amount is a
// skeleton; on error it asks to retry.
export function BalanceCard({
  balance,
  loading,
  error,
  onRetry,
  onWithdraw,
}: BalanceCardProps) {
  const colors = useThemeColors();
  const target = balance ? parseMoney(balance) : 0;
  const shown = useCountUp(Number.isFinite(target) ? target : 0);
  // Count up, then show the API's own string once it lands.
  const display =
    balance && Math.abs(shown - target) >= 0.5
      ? formatLike(balance, Math.round(shown))
      : tidyMoney(balance ?? "");
  const unavailable = loading || error || balance === undefined;

  return (
    <BalanceSurface
      label="Available balance"
      amount={unavailable ? "" : display}
      action={
        <>
          {loading ? (
            <Skeleton className="bg-inverse-foreground/20 h-10 w-48" />
          ) : error || balance === undefined ? (
            <Text
              className="py-1 font-sans-semibold text-base text-inverse-foreground"
              onPress={onRetry}
              accessibilityRole="button"
            >
              Could not load your balance. Tap to retry.
            </Text>
          ) : null}
          <Button
            size="sm"
            onPress={onWithdraw}
            disabled={unavailable}
            icon={
              <Ionicons
                name="arrow-up"
                size={20}
                color={colors["primary-foreground"]}
              />
            }
          >
            Withdraw
          </Button>
        </>
      }
    />
  );
}
