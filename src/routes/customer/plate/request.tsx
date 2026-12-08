import { Redirect } from "expo-router";
import { isBuildPlateEnabled } from "~/features/customer-plate/flag";
import { RequestScreen } from "~/features/customer-plate/screens/request-screen";

// "Build your plate" is off for now: a direct link goes home.
export default function RequestRoute() {
  return isBuildPlateEnabled ? <RequestScreen /> : <Redirect href="/" />;
}
