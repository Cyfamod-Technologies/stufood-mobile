import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * School and food interests picked during onboarding. TODO(backend): the API
 * has no profile fields for them (`profile/update` takes name, phone and
 * password only), so against the real API they are kept on this device, per
 * account, until the backend can store them. Demo mode keeps them in the demo
 * store (`/food/profile`).
 */
export interface LocalProfilePrefs {
  school: string;
  /** `GET /schools` id of `school`; null when unknown (older saves). */
  schoolId: number | null;
  interests: number[];
}

const key = (userId: number) => `customer_prefs_${userId}`;

export async function readLocalPrefs(
  userId: number,
): Promise<LocalProfilePrefs> {
  try {
    const raw = await AsyncStorage.getItem(key(userId));
    const parsed = raw ? (JSON.parse(raw) as Partial<LocalProfilePrefs>) : {};
    return {
      school: typeof parsed.school === "string" ? parsed.school : "",
      schoolId: typeof parsed.schoolId === "number" ? parsed.schoolId : null,
      interests: Array.isArray(parsed.interests)
        ? parsed.interests.filter((n): n is number => typeof n === "number")
        : [],
    };
  } catch {
    return { school: "", schoolId: null, interests: [] };
  }
}

export async function writeLocalPrefs(
  userId: number,
  patch: Partial<LocalProfilePrefs>,
): Promise<void> {
  const current = await readLocalPrefs(userId);
  await AsyncStorage.setItem(
    key(userId),
    JSON.stringify({ ...current, ...patch }),
  );
}
