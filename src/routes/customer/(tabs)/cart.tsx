import { Redirect } from "expo-router";

// The Cart tab is the raised button in the tab bar (see (tabs)/_layout.tsx): it
// opens the Home stack's cart screen and never becomes the focused tab. This
// route only exists so the tab can be registered; a deep link to /cart lands
// on the same screen.
export default function CartTab() {
  return <Redirect href="/(tabs)/home/cart" />;
}
