import { useEffect, useState } from "react";
import NetInfo from "@react-native-community/netinfo";

/** Whether the device has a connection (true until NetInfo says otherwise). */
export function useIsOnline(): boolean {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOnline(state.isConnected ?? true);
    });
    return unsubscribe;
  }, []);

  return online;
}
