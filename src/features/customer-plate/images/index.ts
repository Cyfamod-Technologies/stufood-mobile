import { Image } from "react-native";

// Photos of the single items (Unsplash, free to use). The plate menu is served
// by the mock service until the plate endpoints exist, so the pictures ship in
// the app. Metro needs literal require() paths. Keys are the item names.
const SOURCES: Record<string, number> = {
  "Jollof rice": require("./jollof-rice.jpg"),
  "White rice": require("./white-rice.jpg"),
  "Ofada rice": require("./ofada-rice.jpg"),
  "Tomato stew": require("./tomato-stew.jpg"),
  "Egusi soup": require("./egusi-soup.jpg"),
  "Fried chicken": require("./fried-chicken.jpg"),
  "Grilled fish": require("./grilled-fish.jpg"),
  "Goat meat": require("./goat-meat.jpg"),
  "Fried plantain": require("./fried-plantain.jpg"),
  Coleslaw: require("./coleslaw.jpg"),
  "Zobo 500 ml": require("./zobo.jpg"),
  Chapman: require("./chapman.jpg"),
};

/** URI of the bundled photo for a plate item, or null for an unknown name. */
export function plateItemImage(name: string): string | null {
  const source = SOURCES[name];
  return source ? (Image.resolveAssetSource(source)?.uri ?? null) : null;
}
