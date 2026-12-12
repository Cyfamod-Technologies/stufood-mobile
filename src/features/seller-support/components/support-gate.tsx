import type { ReactNode } from "react";
import { EmptyState } from "~/components/ui/empty-state";
import { FormScreen } from "~/features/seller-account/components/form-screen";
import { isSupportTicketsEnabled } from "../constants";

// Support tickets can be switched off with
// EXPO_PUBLIC_ENABLE_SUPPORT_TICKETS="false"; a deep link then lands on this
// placeholder instead of the screens.
export function SupportGate({ children }: { children: ReactNode }) {
  if (isSupportTicketsEnabled) return children;

  return (
    <FormScreen title="Support tickets">
      <EmptyState
        icon="headset-outline"
        title="Support tickets are not available yet"
        message="This feature is coming soon."
      />
    </FormScreen>
  );
}
