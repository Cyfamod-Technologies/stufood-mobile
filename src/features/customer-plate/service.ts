import { LivePlateService } from "./api";
import { isPlateApiLive } from "./flag";
import { MockPlateService } from "./mock-service";
import type { PlateApi } from "./types";

// The one place that decides where plate data comes from. Swap to the real API
// with EXPO_PUBLIC_PLATE_API="live"; screens and hooks never change.
const PlateService: PlateApi = isPlateApiLive
  ? LivePlateService
  : MockPlateService;

export default PlateService;
