/**
 * The single switch for "Build your plate" in the customer app: the floating
 * button on the restaurant screen, the builder, review and request screens,
 * and the plate cards in Orders and Notifications. **Off for now**, in real
 * builds and in demo mode alike: nothing in the app shows or runs it, and the
 * plate routes redirect home.
 *
 * Turn it on (for example to keep working on it against the in-memory sample)
 * with `EXPO_PUBLIC_ENABLE_BUILD_PLATE="true"`.
 */
export const isBuildPlateEnabled =
  process.env.EXPO_PUBLIC_ENABLE_BUILD_PLATE === "true";

/**
 * Where plate data comes from. Until the backend ships the endpoints in
 * `api.ts`, the app uses the in-memory `mock-service.ts`. Set
 * `EXPO_PUBLIC_PLATE_API="live"` to call the real API instead.
 */
export const isPlateApiLive = process.env.EXPO_PUBLIC_PLATE_API === "live";
