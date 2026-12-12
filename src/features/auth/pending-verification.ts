import type { VerificationChallenge } from "./types";

// The email-verification challenge of a seller login that answered HTTP 202
// (registration email not confirmed yet). Held in JS memory only, never
// persisted: the verification token is not a login token, and an expired
// one means "log in again for new codes".
let pending: { challenge: VerificationChallenge; remember: boolean } | null =
  null;

export const pendingVerification = {
  set(challenge: VerificationChallenge, remember: boolean) {
    pending = { challenge, remember };
  },
  update(challenge: VerificationChallenge) {
    if (pending) pending = { ...pending, challenge };
  },
  get() {
    return pending;
  },
  clear() {
    pending = null;
  },
};
