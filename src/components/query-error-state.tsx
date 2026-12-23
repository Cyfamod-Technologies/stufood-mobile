import { isAxiosError } from "axios";
import { EmptyState } from "~/components/ui/empty-state";
import { useIsOnline } from "~/hooks/use-is-online";

interface QueryErrorStateProps {
  /** What failed to load: "your orders", "this request". */
  what: string;
  onRetry: () => void;
  /** The query's error. When the server answered, its message is shown and
   * the offline variant is skipped (a reply proves the device is online). */
  error?: unknown;
}

/** The server's own message from a failed request, if it sent one. */
function serverMessage(error: unknown): string | null {
  if (!isAxiosError(error) || !error.response) return null;
  const data = error.response.data as { message?: unknown } | undefined;
  const raw = data?.message;
  const text = Array.isArray(raw) ? raw.join(" ") : raw;
  return typeof text === "string" && text.trim() ? text.trim() : null;
}

// The error placeholder every data screen shows when its query fails: the
// offline variant while the device has no connection (and the server sent no
// reply), the error variant with a Retry button otherwise.
export function QueryErrorState({
  what,
  onRetry,
  error,
}: QueryErrorStateProps) {
  const online = useIsOnline();
  const answered = isAxiosError(error) && Boolean(error.response);

  return online || answered ? (
    <EmptyState
      kind="error"
      title={`Could not load ${what}`}
      message={serverMessage(error) ?? "Something went wrong. Try again."}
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
