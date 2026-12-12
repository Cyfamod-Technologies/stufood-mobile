import { Redirect } from "expo-router";

// DISABLED(plate): Plate requests are switched off, so this route always
// goes home, even if EXPO_PUBLIC_ENABLE_PLATE_REQUESTS is set. To
// re-enable, replace this file with the original kept below.
export default function PlateRequestRoute() {
  return <Redirect href="/" />;
}

// Original:
// import { Redirect } from "expo-router";
// import { isPlateRequestsEnabled } from "~/features/seller-plates/config";
// import { PlateRequestScreen } from "~/features/seller-plates/screens/plate-request-screen";
//
// // Plate requests and "Build your own" are off for now: a direct link goes home.
// export default function PlateRequestRoute() {
//   return isPlateRequestsEnabled ? (
//     <PlateRequestScreen />
//   ) : (
//     <Redirect href="/" />
//   );
// }
