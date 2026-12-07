# Brand assets

Per-app artwork for the two Stufood apps (formerly Stuqet). The logo is a
speeding shopping cart (black, with orange speed lines) carrying an orange
graduation cap, with a fork and spoon in the basket, next to the "Stufood"
wordmark ("Stu" black, "food" orange, Urbanist Black Italic as paths).
Colours: ink `#1A1A1A`, orange `#F7931E` (`LOGO_COLORS` in `src/lib/colors.ts`).

- `logo/` — master artwork shared by both apps (SVG sources plus PNG exports):
  - `stufood-logo.svg` / `.png` — horizontal lockup, transparent background
    (PNG is 2400px wide)
  - `stufood-logo-white.svg` / `.png` — lockup on white
  - `stufood-logo-on-dark.svg` / `.png` — lockup with a white "Stu" and cart,
    for dark backgrounds
  - `stufood-mark.svg` / `stufood-mark-1024.png` — cart mark only, transparent
  - `stufood-mark-white.svg` / `stufood-mark-white-1024.png` — cart mark on
    white
- `customer/` — **Stufood** (customers and riders): full-colour mark on white
- `vendor/` — **Stufood Vendor**: white-and-orange mark on a dark `#1A1A1A`
  tile

In the app the same art is drawn with `react-native-svg` by `LogoMark`,
`LogoWordmark` and `Logo` in `src/components/logo.tsx`; keep the paths there in
step with `logo/stufood-mark.svg` if the artwork changes.

`app.config.ts` uses each file below only if it exists, so a build works before
the artwork is added (Expo's defaults are used until then). Each app folder
holds:

| File                                | Used for                         | Size      | Notes                                      |
| ----------------------------------- | -------------------------------- | --------- | ------------------------------------------ |
| `app-icon-1024.png`                 | iOS and Android app icon         | 1024×1024 | Opaque RGB, no transparency                |
| `adaptive-icon-foreground-1024.png` | Android adaptive icon foreground | 1024×1024 | RGBA; art kept inside the inner 66% circle |
| `splash-icon-1024.png`              | Splash screen mark               | 1024×1024 | RGBA, shown on the `#FBFAF8` splash colour |
| `icon-32.png`                       | Web favicon                      | 32×32     | RGBA; simplified mark (no fork and spoon)  |

Store listing graphics (feature graphic, screenshots) belong under
`assets/store/customer/` and `assets/store/vendor/`.
