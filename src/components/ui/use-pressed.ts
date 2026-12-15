import { useCallback, useState } from "react";

// Pressable's `style={({ pressed }) => ...}` callback is dropped by
// react-native-css-interop (0.2.6), so components track the pressed state
// themselves and spread `handlers` onto the Pressable.
export function usePressed() {
  const [pressed, setPressed] = useState(false);
  const onPressIn = useCallback(() => setPressed(true), []);
  const onPressOut = useCallback(() => setPressed(false), []);
  return { pressed, handlers: { onPressIn, onPressOut } };
}
