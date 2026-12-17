# Stufood design system

The tokens and the shared UI kit behind both apps (customer and vendor; the
rider mode lives in the customer app). Everything flows from tokens, so a
screen never hard-codes a colour, radius, font or duration. Logo, toasts, the
vendor and rider patterns are in [DESIGN.md](./DESIGN.md); this file is the
quick reference for the redesign.

Where the code lives:

| File                       | Holds                                                                            |
| -------------------------- | -------------------------------------------------------------------------------- |
| `src/lib/colors.ts`        | `lightColors` / `darkColors`, `SHADOWS`, `useThemeColors()`                      |
| `src/lib/theme-vars.ts`    | turns the palettes into NativeWind CSS variables (`--card`, `--primary`...)      |
| `src/lib/design-tokens.ts` | `RADII`, `SIZES`, `SPACING`, `TYPE` (type scale), `MOTION`; imported by Tailwind |
| `tailwind.config.ts`       | maps tokens to classes: `bg-card`, `rounded-card`, `h-field`, `text-heading`...  |
| `src/components/ui/*`      | the component library (below)                                                    |

## The rules

- Screens are pure white (`background` `#FFFFFF`, dark `#14100C`). Never tint
  one; the peach `Backdrop` is retired.
- Primary `#EB6C1A` carries **white text only when it is large and bold** (3.14:1,
  buttons are 19px bold). Small orange text on white uses `brand-text`
  (`#B54A08`, 5.3:1).
- **Card style** (the current one): white fill, 1px `#E4DCD3` border, 20px
  radius, soft shadow `0 6px 24px rgba(27,19,12,.05)`. It is defined only by
  the `card` and `card-border` tokens plus `SHADOWS.card`, and `Card`,
  `OptionCard`, `StatTile`, `PromoTicket`, `CategoryTile`, `ActionBar` and the
  sheets read them; change those three places and every card follows. Floating
  layers (toasts, banners, sheets, dialogs) are white with a larger shadow.
- Every animation has a reduced-motion fallback: a 200ms fade, no movement.
- Dark theme: every token has a dark value and components never branch on theme.

## Colour tokens

Light values (dark values in `colors.ts`; all text pairs are 4.5:1 or better,
checked with a contrast script):

| Group    | Tokens                                                                                                                                                                                                                                                                                                      |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surfaces | `background` #FFFFFF, `card` #FFFFFF, `card-border` #E4DCD3, `field` #FFFFFF, `muted` #F6F0EA (locked fields, pressed rows), `secondary` #F1ECE6 (segmented track, disabled button), `skeleton` #F1ECE6 / `skeleton-highlight` #FAF6F1, `scrim` rgba(27,19,12,.5), `inverse` #1B130C / `inverse-foreground` |
| Text     | `foreground` #1B130C, `muted-foreground` #6B5E54, `hint` #7A6C60 (placeholder), `subtle` #A39588 (chevrons, never text), `brand-text` #B54A08, `neutral-text` #4A3F36                                                                                                                                       |
| Brand    | `primary` #EB6C1A, `primary-pressed` #D45E10, `tint` #FFF1E7, `tint-border` #F6D5BE, `tint-deep` #FFE2CF (rings, pressed tint)                                                                                                                                                                              |
| Lines    | `border` / `input` #E4DCD3, `border-strong` #D9CBBE, `control` #D9CBBE (unchecked box, toggle off), `divider` #F0EAE3                                                                                                                                                                                       |
| Status   | `success` #1F9D61 (+`-tint` #E8F6EE, `-text` #12724A, `-border` #BFE5D0), `warning` #D97706 (#FFF4DC, #7A4B00, #F0D9A0), `destructive` #EF486A (#FDECF0, #C42048, #F6C7D2), `destructive-solid` #C42048 (fill behind white text), `star` #F59E0B                                                            |

Dark highlights: background `#14100C`, card `#1E1812`, ink `#F7F2EC`, brand text
`#FF9B5A` (8.4:1 on card), border `#3A3027`, primary unchanged,
`destructive-solid` `#D63055` (white on it 4.8:1), `inverse` flips to cream.

## Type

DM Sans only (400 / 500 / 600 / 700 / 800), bundled via
`@expo-google-fonts/dm-sans`; the serif titles are gone (`font-serif-*` classes
alias DM Sans Bold until old screens migrate). Figures are tabular everywhere
(`Text` applies `tabular-nums`). Use `Text` and its variants, which read the
scale in `TYPE`:

| Variant                | Size / line | Weight   | Use                                 |
| ---------------------- | ----------- | -------- | ----------------------------------- |
| `display`              | 32 / 38     | Bold     | Splash, hero                        |
| `screenTitle`          | 28 / 34     | Bold     | Root tab title                      |
| `title` / `sheetTitle` | 22 / 28     | Bold     | Sheet and section titles            |
| `headerTitle`          | 20 / 26     | Bold     | Pushed screen title (compact Title) |
| `heading`              | 17 / 24     | Bold     | Card and list headings              |
| `body`                 | 16 / 24     | Regular  | Default text                        |
| `label`                | 14 / 18     | SemiBold | Field labels, links                 |
| `meta`                 | 13 / 18     | Medium   | Row subtitles (muted)               |
| `caption`              | 12 / 16     | Regular  | Hints, helper text (muted)          |
| `button`               | 19 / 24     | Bold     | Primary buttons (17 for the rest)   |

Minimum body text is 14px; text scales to 130% without clipping prices.

## Space, shape, elevation

- Spacing: 4px base (`SPACING`: 4, 8, 12, 16, 20, 24, 32); screen side padding 20.
- Radius (`RADII`): checkbox 8, field and icon tile 14, card 20, sheet top 28, buttons/badges/chips pill.
- Heights (`SIZES`): field 52, button 56 (small 44), chip 40, badge 24, touch target at least 44.
- Shadows (`SHADOWS`): `card`, `raised` (sheets, floating bars), `button` (orange glow), `cart` (stronger glow), `bar`, `toast`, `sheet`, plus `pill` and `thumb`.
- Icons: Ionicons outline, 24px grid, rounded caps; the active tab icon is filled.

## Motion

`MOTION`: fast 150ms (press, toggle, chip), standard 300ms (toast, sheet,
banners), expressive 450ms (success pop, splash), reduced 200ms (fade), easing
`cubic-bezier(.2, .8, .2, 1)`, press scale `.98`. Check `useReducedMotion()`
(Reanimated) or the platform setting before moving anything; `Toast`,
`OfflineBanner`, `HeroBadge`, `BottomSheet`, `Dialog` and `Skeleton` already do.

## Components (`src/components/ui`)

Public props of the original components are unchanged; additions are optional.

| Component                                                                                                      | Notes                                                                                                                                                                                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`                                                                                                       | variants `default` (orange + glow, pressed `primary-pressed`), `outline` (1.5px strong border), `soft`, `secondary`, `ghost`, `destructive` (`destructive-solid`), `dark`; sizes `default`/`lg` 56, `sm` 44, `icon`. Disabled = neutral fill + muted text; `loading` shows a spinner. |
| `Input`, `FormField`, `Select`, `DateTimeField`                                                                | 52px, 14px radius, 1.5px `input` border; focus = primary border + 4px `tint-deep` ring; error = destructive border + `destructive-tint` ring + icon message; locked = `muted` fill.                                                                                                   |
| `OtpInput`                                                                                                     | N 56px boxes, active ring, filled `border-strong`, error `destructive-tint`.                                                                                                                                                                                                          |
| `Checkbox`, `Radio` (new), `Toggle`                                                                            | 24px (8 radius) / 24px round (7px ring when selected) / 52x32 switch.                                                                                                                                                                                                                 |
| `SegmentedControl`, `Chip`                                                                                     | track `secondary`; chips 40px, unselected white + 1.5px border, selected `tint` + `tint-border` (`icon`, `chevron` optional).                                                                                                                                                         |
| `Badge`                                                                                                        | 24px pill; variants incl. `solid`, `dark`; `icon` slot.                                                                                                                                                                                                                               |
| `QuantityStepper`, `StarRating`, `Avatar`                                                                      | solid orange plus; amber stars; avatar `shape="tile"` and sizes up to `xl`.                                                                                                                                                                                                           |
| `StepProgress`                                                                                                 | "Step 2 of 4" + 6px segments, optional `onSkip`.                                                                                                                                                                                                                                      |
| `OptionCard`, `Accordion`, `ListRow`                                                                           | selectable card; 52px rows; 40px tint tile, semibold title.                                                                                                                                                                                                                           |
| `Card`, `StatTile` (new), `BalanceCard` (new), `CategoryTile` (new), `PromoTicket` (new), `DeliveryPill` (new) | the card surface and its relatives.                                                                                                                                                                                                                                                   |
| `ScreenHeader`, `SectionHeader`, `BackButton`, `RoundIconButton`                                               | 28px root title / 20px pushed title; 44px round buttons with a 1.5px border.                                                                                                                                                                                                          |
| `BottomSheet`, `Dialog` (new), `ToastHost`, `Notice`, `OfflineBanner`, `ForceUpdateModal`                      | overlays: sheet 28px top radius with 44x5 grabber; dialog 24px radius, stacked buttons; `Notice` 14px radius with optional `actionLabel`.                                                                                                                                             |
| `Skeleton`, `EmptyState`, `HeroBadge`                                                                          | shimmer (1.4s sweep, static when reduced); `EmptyState` has `kind` empty, error or offline; `HeroBadge` concentric rings with a solid core.                                                                                                                                           |
| `ActionBar`, `CartBar` (new)                                                                                   | pinned white bar with `note`; floating 60px orange cart pill.                                                                                                                                                                                                                         |
| `CountdownTimer` (new), `StatusTimeline` (new), `ChatBubble` (new), `UploadTile` (new)                         | 64px ring + `useCountdown` (only the disabled plate feature uses it); vertical order stepper; 18px bubbles; 140x110 empty/uploading/done/error tile.                                                                                                                                  |
| `HandlingTag`, `ItemTypeBadge` (new)                                                                           | rider-only: 8 handling tags (32px pills, `full` adds the instruction) and the Food / Product badge.                                                                                                                                                                                   |
| `TabBarIcon`, `TabBarLabel`, `RaisedTabButton`, `useTabBarStyle` (new, `tab-bar.tsx`)                          | shared tab-bar pieces, below.                                                                                                                                                                                                                                                         |

### Tab bars

White bar, hairline top border, 56x30 `tint` pill behind the active icon (filled,
`primary`), 12px labels (active: bold `brand-text`), `SHADOWS.bar`. Built from
the shared pieces in each root `(tabs)/_layout.tsx` with expo-router `<Tabs>`:

- **Customer**: Home, Search, **Cart**, Orders, Profile. Cart is a raised 56px
  orange circle with a 4px white ring and glow (`RaisedTabButton`), showing the
  cart count. It opens the Home stack's existing cart screen and never becomes
  the focused tab (the `(tabs)/cart.tsx` route only registers the tab).
- **Rider** (same layout, role `rider`): Home, Deliveries, Earnings, Profile.
- **Vendor**: Home, Orders, Menu, Money, More.

Pushed screens hide the bar. On Android the part of the Cart circle that rises
above the bar (20px) is outside the bar's bounds; taps on the lower part and the
label work, the circle is sized so its centre sits inside the bar.

## Tablet layout

Phones (window narrower than 600dp) render exactly as designed; the rules below
only apply from 600dp up, and follow the live window width, so rotation and
iPad Split View / Slide Over work (a half-width window is a phone layout).

- **`useResponsive()`** (`src/hooks/use-responsive.ts`): `width`, `height`, `isTablet` (>= 600), `isLandscape`, `columns` (1, or 2 from 700dp) and `contentWidth(size)`. Use it instead of ad-hoc `Dimensions` / width checks.
- **Content column**: content is centred in a max-width column, `"content"` (840dp) or `"form"` (520dp). `PlainStack` wraps every pushed screen in a `ContentColumn` (`src/components/content-column.tsx`): `"content"` by default, `"form"` for a layout that passes `size="form"` (auth, setup, rider setup, legal) and for the single-task routes listed in its `FORM_ROUTES`. `<Screen size>` does the same for screens outside a `PlainStack` (vendor Home, Notifications). `useColumnStyle(size)` gives the style for custom containers; it is `undefined` on phones.
- **Grids**: wrap a list of cards in `<ResponsiveGrid>` (children render untouched on phones), or for a `FlatList` use `useGridList()` + `<GridCell>`. Only lists of independent cards become grids; grouped lists stay one column.
- **Overlays**: `BottomSheet`, toasts and the offline banner use the `"form"` column; `Dialog` already caps at `max-w-sm`; the tab bar keeps its tabs in a 600dp strip.
- **Images** keep `resizeMode="cover"` and get taller on tablets (restaurant cover, dish photo) instead of stretching.
- **Orientation**: `orientation: "portrait"` in `app.config.ts` locks phones only. `ios.requireFullScreen` is `false`, so Expo writes all four iPad orientations (App Store validation for iPad multitasking, ITMS-90474) and the iPad rotates. Android 16+ ignores the lock on screens >= 600dp; older Android tablets stay portrait.

## Adding to the system

Add a token to `colors.ts` (both palettes) and to the colour map in
`tailwind.config.ts`; add numbers to `design-tokens.ts`. New primitives go in
`src/components/ui` with the `cva` pattern, take colours from classes or
`useThemeColors()`, and need a reduced-motion path if they move. Keep the
type-scale names in `TYPE` in sync with `cn()` (it teaches tailwind-merge the
`text-*` sizes).
