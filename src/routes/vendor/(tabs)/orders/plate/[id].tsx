import { Redirect } from "expo-router";
import { isPlateRequestsEnabled } from "~/features/seller-plates/config";
import { PlateRequestScreen } from "~/features/seller-plates/screens/plate-request-screen";

// Plate requests and "Build your own" are off for now: a direct link goes home.
export default function PlateRequestRoute() {
  return isPlateRequestsEnabled ? (
    <PlateRequestScreen />
  ) : (
    <Redirect href="/" />
  );
}
