import { Redirect } from "expo-router";

// DISABLED(plate): "Build your plate" is switched off, so this route always
// goes home, even if EXPO_PUBLIC_ENABLE_BUILD_PLATE is set. To
// re-enable, replace this file with the original kept below.
export default function ReviewRoute() {
  return <Redirect href="/" />;
}

// Original:
// import { Redirect } from "expo-router";
// import { isBuildPlateEnabled } from "~/features/customer-plate/flag";
// import { ReviewScreen } from "~/features/customer-plate/screens/review-screen";
//
// // "Build your plate" is off for now: a direct link goes home.
// export default function ReviewRoute() {
//   return isBuildPlateEnabled ? <ReviewScreen /> : <Redirect href="/" />;
// }
