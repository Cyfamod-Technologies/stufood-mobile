import { EmptyState } from "~/components/ui/empty-state";
import { useIsOnline } from "~/hooks/use-is-online";

interface QueryErrorStateProps {
  /** What failed to load: "your orders", "this request". */
  what: string;
  onRetry: () => void;
}

// The error placeholder every data screen shows when its query fails: the
// offline variant while the device has no connection, the error variant with a
// Retry button otherwise.
export function QueryErrorState({ what, onRetry }: QueryErrorStateProps) {
  const online = useIsOnline();

  return online ? (
    <EmptyState
      kind="error"
      title={`Could not load ${what}`}
      message="Something went wrong. Try again."
      actionLabel="Retry"
      onAction={onRetry}
    />
  ) : (
    <EmptyState
      kind="offline"
      title="You are offline"
      message={`Connect to the internet to load ${what}.`}
      actionLabel="Retry"
      onAction={onRetry}
    />
  );
}
