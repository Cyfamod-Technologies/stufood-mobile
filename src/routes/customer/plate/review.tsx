import { Redirect } from "expo-router";
import { isBuildPlateEnabled } from "~/features/customer-plate/flag";
import { ReviewScreen } from "~/features/customer-plate/screens/review-screen";

// "Build your plate" is off for now: a direct link goes home.
export default function ReviewRoute() {
  return isBuildPlateEnabled ? <ReviewScreen /> : <Redirect href="/" />;
}
