import { Redirect } from "expo-router";
import { isPlateRequestsEnabled } from "~/features/seller-plates/config";
import { PlateItemScreen } from "~/features/seller-plates/screens/plate-item-screen";

// Plate requests and "Build your own" are off for now: a direct link goes home.
export default function AddPlateItemRoute() {
  return isPlateRequestsEnabled ? <PlateItemScreen /> : <Redirect href="/" />;
}
