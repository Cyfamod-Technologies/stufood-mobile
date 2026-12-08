import { Redirect } from "expo-router";
import { isBuildPlateEnabled } from "~/features/customer-plate/flag";
import { BuilderScreen } from "~/features/customer-plate/screens/builder-screen";

// "Build your plate" is off for now: a direct link goes home.
export default function BuilderRoute() {
  return isBuildPlateEnabled ? <BuilderScreen /> : <Redirect href="/" />;
}
