import { Redirect } from "expo-router";

// DISABLED(plate): "Build your plate" is switched off, so this route always
// goes home, even if EXPO_PUBLIC_ENABLE_BUILD_PLATE is set. To
// re-enable, replace this file with the original kept below.
export default function BuilderRoute() {
  return <Redirect href="/" />;
}

// Original:
// import { Redirect } from "expo-router";
// import { isBuildPlateEnabled } from "~/features/customer-plate/flag";
// import { BuilderScreen } from "~/features/customer-plate/screens/builder-screen";
//
// // "Build your plate" is off for now: a direct link goes home.
// export default function BuilderRoute() {
//   return isBuildPlateEnabled ? <BuilderScreen /> : <Redirect href="/" />;
// }
