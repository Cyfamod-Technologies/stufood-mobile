import Constants from "expo-constants";
import { Platform } from "react-native";
import { axiosInstance } from "~/lib/config/axios";
import type { AppVersionConfig } from "./types";

class AppVersionService {
  /**
   * Fetch the minimum required app version from the backend.
   * Uses the public (unauthenticated) axios instance — this check runs
   * before the user logs in.
   * GET /get-app-version?app&platform returns { version } (the minimum set
   * in admin System > Update). Fails open (returns null) so an erroring
   * endpoint never blocks the app.
   */
  static getMinRequiredVersion = async (): Promise<AppVersionConfig | null> => {
    try {
      // Per-app / per-platform minimums (backend TSK 00202): `app` is the
      // build's route (customer | vendor), `platform` android | ios.
      const route = Constants.expoConfig?.extra?.route;
      const app = route === "vendor" ? "vendor" : "customer";
      const platform = Platform.OS === "ios" ? "ios" : "android";
      const { data } = await axiosInstance.get<AppVersionConfig>(
        "/get-app-version",
        { params: { app, platform } },
      );
      return data ?? null;
    } catch {
      // Network / server error: fail open so the app is never blocked by
      // this check.
      return null;
    }
  };
}

export default AppVersionService;
