import { Notice } from "~/components/ui/notice";
import { Screen } from "~/components/screen";
import { ScreenHeader } from "~/components/ui/screen-header";
import { SegmentedControl } from "~/components/ui/segmented-control";
import { Text } from "~/components/ui/text";
import { isThemeSwitchEnabled } from "~/lib/config/features";
import { useThemeStore, type ThemePreference } from "~/lib/stores/theme-store";

const OPTIONS = [
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
  { label: "System", value: "system" },
];

// Appearance: Light, Dark or System (follow the phone). Profile data lives in
// Shop settings, sign-out in More.
export function AppearanceScreen() {
  const preference = useThemeStore((state) => state.preference);
  const setPreference = useThemeStore((state) => state.setPreference);

  return (
    <Screen className="bg-transparent">
      <ScreenHeader title="Appearance" back />

      {isThemeSwitchEnabled ? (
        <>
          <SegmentedControl
            options={OPTIONS}
            value={preference}
            onChange={(value) => setPreference(value as ThemePreference)}
          />
          <Text variant="caption">System follows your phone setting.</Text>
        </>
      ) : (
        <Notice tone="info">
          The theme is fixed in this version of the app.
        </Notice>
      )}
    </Screen>
  );
}
