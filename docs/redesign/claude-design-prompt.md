# Stufood redesign: prompt for Claude Design

Paste everything below the line into Claude Design. Before you send it, attach
the logo files (see "Logo" in section 2).

---

# ROLE AND GOAL

You are the lead product designer for **Stufood**, a campus food-delivery
platform for university students in Nigeria. Redesign the whole mobile product
from scratch on this canvas. Do not copy the old screens; keep the flows,
features and data exactly as described here and give them a new, modern,
cleaner look.

There are two mobile builds, designed on three canvas pages:

| Canvas page | Content                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------- |
| Page 1      | **Customer app**, including the **Rider mode** (riders are a role inside the customer app, not a build) |
| Page 2      | **Vendor app** (food shops only)                                                                        |
| Page 3      | **Design system** (tokens, type, components, logo, motion, patterns)                                    |

## BUILD ORDER (important)

Page 3 is the third page on the canvas but it is **built first**.

1. Build **Page 3 (Design system)** completely: tokens, type scale, logo lockups, every component with its states.
2. Then build **Page 1 (Customer and Rider)**, using only components from Page 3.
3. Then build **Page 2 (Vendor)**, using only components from Page 3.
4. If a screen needs something the system does not have, add it to Page 3 first, then use it. Never style a one-off on a screen page.

Every frame is an iPhone, **390 x 844**. Show an Android-style variant only for the splash screen and the tab bar. Group each flow in a labelled row with arrows between screens. Label each frame with its screen name and its state (default, loading, empty, error, offline, success, and so on).

---

# 1. WHAT STUFOOD IS

- **Customers** (students) order food from vendors on their own campus: meals, snacks and drinks, for **delivery, pickup or dine-in**.
- **Riders** (also students or locals) take delivery jobs, update each stage, collect cash when needed, and see their earnings. Riders are the **only** role that handles both **food** and **products**, so every delivery tells the rider exactly what they are picking up and how to handle it (see section 6.6).
- **Vendors** run a food shop. They manage the menu, orders, money and payouts.
- Currency is Nigerian naira (**₦**). Amounts such as ₦3,500 and ₦12,500. Dates are day-month-year. The tone is friendly, short and campus-casual. No long paragraphs.
- **Both mobile apps are food only.** Customers and vendors never see, sell, search, cart or manage products, anywhere. Do not design product listings, product categories, "Add product", stock counts, product shop types, or service shops.
- Non-food **products** are sold only on the Stufood website (out of scope). Those orders still need a rider, so product deliveries appear **only in the rider's screens**, never in the customer or vendor apps.

---

# 2. BRAND CONSTRAINTS (non-negotiable)

## Colour

- **Screen background: pure white `#FFFFFF`** on every screen, in both apps. No off-white and no coloured screen backgrounds.
- **Primary: the existing app orange `#EB6C1A`.** Use it for the one main action per screen, the active tab, selected states and key highlights.
- Because the screens are now pure white, separate cards and fields with a **hairline border `#E4DCD3`** and a very soft shadow, not with a tinted background.
- Use the existing neutrals and status colours below. You may refine them slightly, but keep the same roles.

| Role                              | Value                                                          |
| --------------------------------- | -------------------------------------------------------------- |
| Background                        | `#FFFFFF`                                                      |
| Card / field                      | `#FFFFFF` with 1px `#E4DCD3` border                            |
| Muted fill (locked, pressed)      | `#F6F0EA`                                                      |
| Segmented track                   | `#F1ECE6`                                                      |
| Ink (main text)                   | `#1B130C`                                                      |
| Muted text                        | `#6B5E54`                                                      |
| Placeholder                       | `#7A6C60`                                                      |
| Subtle (chevrons)                 | `#A39588`                                                      |
| Primary                           | `#EB6C1A` (white text on it is large and bold only, 3.1:1)     |
| Brand text (small orange text)    | `#B54A08` (5.3:1 on white; never use `#EB6C1A` for small text) |
| Tint / tint border / tint deep    | `#FFF1E7` / `#F6D5BE` / `#FFE2CF`                              |
| Border / strong / divider         | `#E4DCD3` / `#D9CBBE` / `#F0EAE3`                              |
| Success (+tint, text, border)     | `#1F9D61` / `#E8F6EE` / `#12724A` / `#BFE5D0`                  |
| Warning (+tint, text, border)     | `#D97706` / `#FFF4DC` / `#7A4B00` / `#F0D9A0`                  |
| Destructive (+tint, text, border) | `#EF486A` / `#FDECF0` / `#C42048` / `#F6C7D2`                  |

Page 3 must also show a **dark theme** token set (background `#14100C`, card `#1E1812`, ink `#F7F2EC`, brand text `#FF9B5A`, border `#3A3027`, primary unchanged). The screens themselves are designed in light mode only.

## Logo

Use the **Stufood logo we designed together**: a speeding shopping cart (ink black `#1A1A1A`, with three orange `#F7931E` speed lines) carrying an orange graduation cap, with a fork and spoon in the basket, next to the wordmark **"Stufood"** ("Stu" in black, "food" in orange, heavy italic geometric sans, Urbanist Black Italic).

- **Attach these files to this prompt and use them as the source of truth. Do not redraw the logo.** They live in the repo at `assets/brand/logo/`:
  `stufood-logo.svg` (horizontal lockup), `stufood-mark.svg` (cart mark only), `stufood-logo-on-dark.svg`, `stufood-mark-white.svg`.
- Show on Page 3: the horizontal lockup, the stacked lockup, the mark alone, the white-on-orange version, the on-dark version, the app icon (mark on a rounded square), clear-space rules (half the cart width on every side) and minimum sizes.
- **Customer app icon:** full-colour mark on white. **Vendor app icon:** white and orange mark on a dark `#1A1A1A` tile, plus a small **VENDOR** pill next to the wordmark inside the vendor app.
- The logo keeps its own lettering. Do not use the wordmark font for anything else.

## Typography

Use a **single, highly readable family that suits mobile**: **DM Sans** for everything (it is already bundled in the app).

- Drop the serif titles of the old design. Headlines are DM Sans Bold. Do not mix in a second text family.
- Use lining, **tabular figures** for prices, counts and times so numbers line up.
- Weights: Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold 800.

| Style        | Size / line | Weight | Use                                |
| ------------ | ----------- | ------ | ---------------------------------- |
| Display      | 32 / 38     | 700    | Splash and onboarding              |
| Screen title | 28 / 34     | 700    | Root tab title                     |
| Title        | 22 / 28     | 700    | Sheets, pushed headers             |
| Heading      | 17 / 24     | 700    | Card and section titles            |
| Body         | 16 / 24     | 400    | Default text                       |
| Label        | 14 / 18     | 600    | Field labels                       |
| Meta         | 13 / 18     | 500    | Row subtitles (muted)              |
| Caption      | 12 / 16     | 400    | Hints, helper text                 |
| Button       | 19 / 24     | 700    | Primary buttons (17 for secondary) |

Minimum body text is 14px. Touch targets are at least 44px.

## Shape and elevation

Field height 52, radius 14. Button height 56, fully round (pill). Card radius 20. Icon tile radius 14 (40px in rows, 60px for thumbnails). Bottom sheet top radius 28 with a 44 x 5 grabber. Status badge 24px tall, pill. Checkbox 24px, radius 8. Soft, warm shadows only (low opacity, large blur). Orange glow under the primary button.

## Iconography and imagery

- Outline icons, 24px grid, 1.75px stroke, rounded caps (Ionicons style). Filled variant only for the active tab.
- **Photography comes from Unsplash.** Use real `images.unsplash.com` URLs; search for each image and do not invent photo IDs. Photos must be warm, bright and appetising, shot in or near Nigerian or West African settings where possible, with real people and real food, not stock-looking studio shots. Round every photo (radius 20 on cards, 32 on hero images). Use Unsplash for: onboarding slides, restaurant covers, dish photos, rider and customer avatars, empty states if useful. Credit is not shown in the UI.

---

# 3. ARCHITECTURE (what the design must be faithful to)

## 3.1 System

```
 Customer build (Stufood)          Vendor build (Stufood Vendor)
 one Expo / React Native app       one Expo / React Native app
   roles: customer | rider           one shop type: food
            \                              /
             \--------- Laravel REST API (v2, token auth) ---------/
                              |
        Orders, menus, carts, coupons, payments (online + cash on delivery),
        delivery-boy endpoints, seller endpoints, chat, notifications, schools

 The website (sells non-food products; its orders are delivered by the same riders) and an admin
 dashboard exist but are NOT in this design. Riders receive both food and product deliveries.
```

- Both apps share one component library, so **one design system** serves both. Only the logo tile, the VENDOR pill and navigation differ.
- Auth is token based. Biometric (fingerprint / Face ID) can unlock a saved session. Sessions can expire.
- Server state loads asynchronously, so **every data screen needs four states**: loading (skeleton shimmer, not spinners), empty (illustration + one action), error (message + Retry), and offline (a banner at the top). Show these in the design.
- Toasts: floating cards pinned to the top (success, info, warning, error), 3 visible at most, dismiss by swipe.
- Platform shell: an offline banner, a force-update modal ("Update required") and an OTA "Restart to update" banner exist on every screen. Design those three once on Page 3.

## 3.2 Navigation

**Customer app, role = customer** (bottom tab bar, 4 tabs): **Home, Search, Orders, Profile**.
**Customer app, role = rider** (4 tabs): **Home, Deliveries, Earnings, Profile**.
The same Restaurant, Dish, Cart, Checkout, Address, Placed, Track, Chat and Notifications screens can be opened from inside Home, Search or Orders, and Back returns to the tab you came from. Pushed screens hide the tab bar.

**Vendor app** tab bar (one layout, 5 tabs): **Home, Orders, Menu, Money, More**.

- Top-level extras outside the tabs: Notifications (bell on Home), Messages (from More and Home).

Tab bar style: white, hairline top border, 56 x 30 pill behind the active icon (tinted `#FFF1E7`), 12px labels, active label in brand text.

## 3.3 Roles and state machines

**Order status (customer view):** `pending → confirmed → preparing → ready → picked up → on the way → delivered`, or `cancelled` at any early point. Pickup and dine-in orders skip the rider steps.
**Delivery status (rider and vendor view):** `pending → confirmed → picked up → on the way → delivered`, or `cancelled`.
**Payment:** `online` or `cash on delivery`; status `paid` or `unpaid`.
**Fulfilment modes:** delivery, pickup, dine-in (a vendor can offer any combination).
**Plate request status** _(new feature, "Build your plate")_: `awaiting vendor → awaiting payment → confirmed`, then it joins the delivery status chain above. Dead ends: `declined` (vendor said no, with a reason), `expired` (vendor did not answer in **10 minutes**), `payment expired` (customer did not pay or choose cash within **10 minutes** of acceptance), `cancelled` (customer cancelled before the vendor accepted). The customer pays only **after** the vendor accepts, so there are no refunds for declined plates.
**Delivery item type** _(rider view only)_: `food` or `product`. Food comes from a campus vendor; a product comes from the website's seller or pickup point. The type, the handling tags and the package count travel with every delivery (see 3.4 and 6.6).
**Dish status:** available, sold out, scheduled (for example "12:00 to 15:00").
**Rider application:** not applied → under review (pending approval) → approved (or rejected, with a reason and the option to fix and resubmit).
**Vendor account:** active, under review, suspended, session expired. Verification badge: unverified or verified.

## 3.4 Key data the screens show

- **Vendor card:** logo (or initials tile fallback), cover photo, rating and review count, ETA minutes, prep minutes, delivery fee, open or closed ("Opens 11:00"), school, supported modes, categories, favourite heart.
- **Dish:** photo, name, description, base price, sizes (priced), add-ons (priced), section, prep time, status, vendor, favourite.
- **Cart:** grouped by vendor; each line has the variation text ("Large · Extra chicken, Fried plantain"), quantity, unit price, line total, optional note. One coupon per vendor group (example codes `WELCOME10`, `CAMPUS20`). Totals: subtotal, delivery fee, discount, total. Starting a cart from another vendor prompts "Start a new cart?".
- **Order:** code, vendor, status, item count, total, placed time, ETA, payment type and status, address, rating state.
- **Tracking:** step list (confirmed, picked up, on the way, delivered), rider card (name, avatar, vehicle, call), live map with the vendor pin, rider pin, home pin and route line, ETA.
- **Rider dashboard:** assigned, picked up, on the way, done counts; today's earnings, yesterday's earnings, cash collected today, total earnings.
- **Vendor dashboard:** 7-day sales bar chart (delivered revenue), counters (New orders, On delivery, Delivered), "Needs your attention" list (for example "Verify your shop"), quick actions.
- **Delivery (rider)** _(item fields are new)_: pickup stop (vendor or seller name, logo, address, phone), drop-off stop, payment (cash to collect or paid), plus what is being carried:
  - **Item type:** `Food` or `Product`, shown as a badge.
  - **Package count:** number of bags, boxes or containers ("2 bags").
  - **Item list:** names and quantities ("Jollof rice x2, Chicken x1, Zobo 500 ml x1").
  - **Size:** Small, Medium or Large (so the rider knows if it fits their vehicle).
  - **Handling tags**, from this fixed set, each with an icon and a one-line instruction: **Hot** (deliver quickly), **Cold** (keep cool), **Liquid or spill risk** (stay level), **Keep upright**, **Fragile** (no stacking, no drops), **Heavy**, **Bulky**, **Keep dry**.
  - **Sender note:** optional, up to 140 characters ("Soup is in the top bag").
  - Food gets sensible default tags (hot meals: Hot; soup, stew and drinks: Liquid, Keep upright). Products carry the tags the website seller set.
- **Plate item** _(new)_: photo, name, category (Base, Stew or soup, Protein, Sides, Drinks), price per portion, portion label ("1 scoop", "1 piece"), max quantity, available or sold out. A shop can switch "Build your own" on or off.
- **Plate request** _(new)_: vendor, list of plate lines (item, portion label, quantity, line price), optional plate name and note, mode (delivery, pickup, dine-in), total, status, a response countdown (10 min), and on a decline the **reason**, the unavailable items, and an optional short note. Prices are locked when the plate is sent.
- **Decline reasons** _(new, one shared list)_: Item not available (vendor ticks which items), Shop is too busy, Closing soon or closed, Can't deliver to that area, Combination not possible, Other (short text up to 140 characters). The same list is used when a vendor cancels any normal order, so a customer always sees a reason.
- **Money (vendor):** available balance, commission taken per order, payment history, withdrawals (pending or paid), minimum withdrawal.

---

# 4. PAGE 3: DESIGN SYSTEM (build this FIRST)

Create the Page 3 sections in this order, each as its own labelled board:

1. **Brand:** logo lockups and app icons (section 2), clear space, minimum size, do and don't.
2. **Colour:** every token above with its role, contrast ratios, and the two rules: white-on-orange for large bold text only, and orange text on white uses brand text `#B54A08`. Show light tokens and the dark set.
3. **Typography:** the DM Sans scale above on a white sample screen, including tabular numerals in prices.
4. **Spacing, radius, elevation, grid:** 4px base unit (4, 8, 12, 16, 20, 24, 32), 20px screen side padding, radius and shadow tokens.
5. **Iconography:** the icon set with sizes and the active and inactive tab icons.
6. **Components, each with default, pressed, focused, disabled, loading, error where they apply:**
   Buttons (primary orange pill with glow, outline, soft, ghost, destructive, small 44px, icon, social Google and Apple), inputs (default, focus, error, verified check, locked, with start and end icons, password with show toggle, phone with country prefix), OTP 6-box input, checkbox, toggle, segmented pill control, chips (filter, selectable), badges (status: default, neutral, success, warning, destructive, outline), list row, cards (vendor card, dish card, order card, delivery card, stat tile, balance card), select and picker, quantity stepper, star rating (display and tappable), option card (radio or tick), accordion, avatar and shop logo (initials fallback), search field, section header, step progress ("Step 2 of 4"), hero badge (concentric circles around an icon for success screens), notice banner (info, success, warning, error), toast, bottom sheet, modal and alert, skeleton shimmer, empty state, error state, offline banner, force-update modal, tab bars (customer, rider, vendor), screen header (root and pushed), floating cart bar, action bar pinned to the bottom, map card with pins and route; for the **rider handling** _(new)_: **item type badge** (Food, Product), **handling tag chip** (icon + label, one per tag: Hot, Cold, Liquid, Keep upright, Fragile, Heavy, Bulky, Keep dry), **"What you're picking up" card**, **pickup checkpoint sheet** and **time-sensitive indicator**; and, for **Build your plate** _(new)_: the **floating "Build your plate" button** (extended pill with icon, collapses to an icon while scrolling, disabled when the shop is closed), **plate item row** (photo, name, portion label, price, quantity stepper, sold-out state), **category header with item count**, **sticky plate total bar** ("3 items · ₦4,200 · Review plate"), **plate summary card**, **countdown timer** (ring or text, 10:00, turns warning colour in the last minute), **request status banner** (waiting, accepted, declined, expired), **decline reason sheet** (radio list with an item checklist for "Item not available"), and the **"Needs response" request card** for vendors.
7. **Motion:** the splash animation, onboarding slider, button press, success pop with confetti, count-up numbers, skeleton shimmer, bar chart rising, bottom sheet, toast. Provide durations and easing (standard ease-out, 200 to 450ms). Everything must have a reduced-motion alternative (fade only).
8. **Patterns:** form layout, list with pull to refresh, checkout summary, status timeline (vertical stepper), chat bubbles (mine and theirs, timestamps), image upload tile (empty, uploading, uploaded), confirmation and success screen layout.
9. **Accessibility notes:** contrast, 44px targets, labels, focus order, dynamic text up to 130%.

---

# 5. SPLASH AND ONBOARDING (design as an animated, interactive prototype)

## 5.1 Animated splash screen (customer app and vendor app)

White background. Total length about 2.4 seconds, then it cross-fades into the next screen (onboarding if first launch, Home if a session exists).

Sequence for the customer app:

1. 0.0 to 0.4s: three orange speed lines slide in from the left edge and settle.
2. 0.3 to 0.9s: the black cart rolls in from the left with a slight overshoot, wheels turning.
3. 0.8 to 1.2s: the graduation cap drops onto the basket with a small bounce; the tassel swings once.
4. 1.1 to 1.4s: the fork and spoon pop up inside the basket.
5. 1.3 to 2.0s: the wordmark "Stu" then "food" reveals left to right ("food" in orange), with a soft orange glow under the cart.
6. 2.0 to 2.4s: hold, then fade out.

The vendor splash uses the same animation with the white-and-orange mark on a dark tile and the **VENDOR** pill fading in under the wordmark. Provide the splash as an animated HTML/CSS prototype and also as a static frame sequence (3 key frames) so engineers can see the timing.

## 5.2 Onboarding slider (first launch)

Full-screen horizontal slider, **3 slides per app**, swipeable, with **real Unsplash photography** and text on every slide.

Layout of each slide:

- Top 58% of the screen: one large hero photo with a 32px bottom-left and bottom-right radius, subtle parallax as you swipe.
- Over the photo's bottom edge: a floating white info chip tied to the slide (for example "Your school" pill, "Meals · Snacks · Drinks" tags, a live "Arriving in 12 min" card) to add depth.
- Below the photo on white: Display title, Body text (max two lines), the pager dots (the active dot is a 24px orange pill, the others are 8px circles in `#E4DCD3`).
- Bottom: a full-width orange pill button ("Next", and "Get started" on the last slide). A "Skip" text button in the top-right of the screen (sits over the photo with a soft white pill behind it).
- Motion: photo cross-slides with parallax, title and body fade up with a 60ms stagger, dots morph, the button label cross-fades.

**Customer slides**

| #   | Title                    | Body                                                                                  | Photo search ideas for Unsplash                                                                 |
| --- | ------------------------ | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 1   | Food from your campus    | Order from food vendors at your school and see what is available near you.            | university students eating together outdoors; campus food stall; West African students laughing |
| 2   | Meals, snacks and drinks | Order a meal, a snack or a drink for delivery or pickup, all from one app.            | jollof rice plate; suya skewers; fresh juice and smoothies; fried plantain                      |
| 3   | Track every order        | Follow your order from confirmed to delivered, and message the seller if you need to. | delivery rider on a motorbike city; person holding phone with a food bag                        |

**Vendor slides**

| #   | Title                     | Body                                                                       | Photo search ideas for Unsplash                               |
| --- | ------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 1   | Open your shop in minutes | Add your menu, set your hours and start taking orders from students.       | chef cooking in a small kitchen; food vendor behind a counter |
| 2   | Manage every order        | Accept, prepare and hand off orders, and chat with customers in one place. | restaurant worker packing a takeaway bag; phone with orders   |
| 3   | Get paid, simply          | Watch your sales grow and withdraw to your bank account when you want.     | smiling small business owner; mobile payment                  |

After the last slide: customer goes to **Create account / Log in**; vendor goes to **Log in** (vendors register on the website, so the vendor welcome screen has a "Register your shop on the web" link instead of a create-account button).

---

# 6. PAGE 1: CUSTOMER APP AND RIDER MODE

Design every flow below as a labelled row of frames. For each screen also design the loading, empty and error state where data is shown. Anything marked _(new)_ does not exist in the current app: design it as a proposal and flag it on the canvas with a small "New" tag so the team can accept or drop it.

## 6.1 Entry, sign up and setup

1. **Splash (animated)** → **Welcome** ("Everything on campus, in one place." plus "Get started" and "I have an account"). If a session token exists the app skips straight to Home.
2. **Onboarding slides** (3, section 5.2).
3. **Create account:** full name, a segmented switch **Email | Phone**, the contact field, password, a "I agree to the Terms and Privacy Policy" checkbox (links open the **Terms** and **Privacy** screens), Google and Apple sign-in buttons separated by "Or". Inline validation errors.
4. **Verify contact:** 6-digit OTP, resend timer, change contact link, success tick. This happens **before** the account is created.
5. **Role picker:** two large cards, **"Order food"** (customer) and **"Deliver as a rider"** (the dark card variant). Rider leads to Rider setup (6.6). Customer continues below.
6. **Customer setup (4 steps with the "Step x of 4" progress and a Skip, then a finish screen):**
   - **School:** search list of schools, empty state "No school found".
   - **Food you like:** multi-select food-type chips with photos.
   - **Delivery address:** state, city, area, street address, phone, "make default".
   - **Notifications:** permission explainer with benefits.
   - **Fingerprint / Face ID:** enable biometric login.
   - **All set:** success hero with confetti and a "Start ordering" button.
7. **Log in:** segmented **Email | Phone**, password, "Forgot password?", fingerprint shortcut, Google and Apple, link to Create account. States: wrong password error, account locked.
8. **Forgot password** → **Check your inbox / enter code** → **Reset password** (new password with strength meter) → **Reset success**.

## 6.2 Customer: Home, Search, restaurant and dish

1. **Home:** header with school pill (tap to change), notifications bell with unread dot, cart icon with count; search field; category chips (All, Rice, Snacks, Drinks, and so on); "Open now near you" vendor cards; "Popular dishes" horizontal cards; "Your favourites"; an **active order card** _(new)_ pinned near the top when an order is in progress (status, ETA, "Track").
2. **Search:** search field with recent and **trending searches**; filter chips (Delivery, Pickup, Under ₦3,000, Open now), food types; results as a mixed list of vendors and dishes; no-results state with suggestions.
3. **Restaurant:** cover photo, logo, name, rating, ETA, prep time, delivery fee, supported modes, favourite heart; "Closed right now" notice (opens at 11:00); sticky menu section tabs; dish rows with photo, price and a quick add button; sold-out and scheduled dishes dimmed with a label; **floating cart bar** at the bottom ("2 items · ₦6,500 · View cart"); the **floating "Build your plate" button** _(new)_ sits just above the cart bar, only when this shop has the feature on and at least one item available (hidden otherwise, disabled with the "Opens 11:00" notice when the shop is closed).
4. **Dish detail:** large photo, name, description, prep time, **size** options (radio, priced), **add-ons** (checkboxes, priced), note to the vendor, quantity stepper, mode selector, **Add to cart · ₦x** button, sold-out and scheduled variants, "Start a new cart?" dialog when switching vendors.

## 6.2b Build your plate _(new feature)_

The customer builds their own meal from the shop's single items (rice, stew, meat, sides, drinks), sees the total, and sends it to the vendor. The vendor accepts or declines. **The customer pays only after the vendor accepts.** One plate per request, kept separate from the normal cart (it does not mix with dishes in the cart).

Design these screens as one connected row, plus a second row for the end states:

1. **Entry:** the restaurant page with the floating "Build your plate" button (see 6.2). Show it collapsed, expanded, disabled (shop closed) and hidden (no items).
2. **Builder:** header with shop name and a close button; category tabs or sticky category headers (Base, Stew or soup, Protein, Sides, Drinks); plate item rows with photo, name, portion label ("1 scoop"), price and a quantity stepper (respecting each item's max); sold-out items dimmed with a label; **sticky total bar** ("3 items · ₦4,200 · Review plate"). States: empty plate, building, item sold out while building, loading skeleton, error with Retry, offline.
3. **Review plate:** a summary of every selected line with edit quantity and remove, a subtotal, an optional **plate name** ("Ada's lunch") and a **note to the vendor**, the fulfilment mode (Delivery | Pickup | Dine-in) with the address card for delivery, an estimated prep time, and one pinned button **"Send to vendor"**. A small line under the button explains: "You only pay after the vendor accepts." Validation: at least one item, and the shop's required categories (for example "Add a base to continue"). If an item became unavailable, flag that line and block sending.
4. **Waiting for vendor:** vendor logo, "Waiting for {Vendor} to accept your plate", a **10:00 countdown**, a compact plate summary, and a **Cancel request** button (with a confirm sheet). Show the countdown in its last-minute warning state too.
5. **Accepted, pay now:** a success banner "{Vendor} accepted your plate", the **price locked** summary, a **10:00 payment countdown**, the payment choice (**Pay online** | **Cash on delivery**) and the confirm button. After this the order continues in the normal Track screen (6.4).
6. **Declined:** a clear but friendly screen: "{Vendor} couldn't make your plate", the **reason** shown prominently (for example "Item not available: Stew, Goat meat"), the optional vendor note, and three actions: **Edit plate** (reopens the builder with the same selections and the unavailable items already flagged), **Order something else**, **Message vendor**.
7. **Expired:** "{Vendor} didn't respond" with **Try again** and **Order something else**. **Payment expired:** "Payment time ran out, your plate was cancelled" with **Build again**.
8. **Cancelled by you:** a short confirmation state that returns to the restaurant page.
9. **Leaving halfway:** a "Discard your plate?" confirm sheet (Keep building | Discard). The unfinished plate is saved as a **draft per shop** and shows a "Continue your plate" chip on that restaurant page.
10. **Notifications and Orders:** each state above produces a notification and an order card with its status badge (Awaiting vendor, Awaiting payment, Declined, Expired, Cancelled). Declined cards show the reason in one line.

## 6.3 Cart, checkout and placing an order

1. **Cart:** grouped by vendor; line items with thumbnail, variation text, stepper, note, remove; coupon field with applied and invalid states ("10% off food, up to ₦500. You save ₦430."); subtotal, delivery fee, discount and total; "Checkout" button.
2. **Checkout:** mode selector (Delivery | Pickup | Dine-in), delivery address card (change), payment choice (**Pay online** | **Cash on delivery**), order summary, estimated arrival, place order button.
3. **Addresses** list (default badge) and **Address form** (state, city, area, address, phone, default toggle).
4. **Online payment** _(new, the gateway is not wired in the app yet)_: a payment sheet with success and failed states ("Payment did not go through, try again").
5. **Order placed:** success hero with confetti, order code, ETA, "Track order" and "Back to home".

## 6.4 Orders, tracking and chat

1. **Orders:** status filter chips (All, Active, Delivered, Cancelled); order cards with vendor logo, code, item count, total, status badge, "Rate" for delivered unrated orders; empty state "No orders yet".
2. **Order detail** _(new)_: line items, totals, payment, address, reorder, cancel when allowed, help.
3. **Track order:** map with vendor, rider and home pins and the route; bottom sheet with the four-step timeline, rider card (photo, name, vehicle, call and chat buttons), ETA; finished and cancelled variants.
4. **Chat with vendor** (per order): bubbles, timestamps, composer, "typing" indicator, empty state.
5. **Rate your order** (a bottom sheet opened from a delivered order): star rating, quick tags, comment, submit, thank-you state.
6. **Notifications:** grouped list (order updates, promos), unread dots, empty state.

## 6.5 Customer Profile

Profile header (avatar, name, school), then rows: **Delivery addresses**, **Food you like**, **Notifications**, **Appearance** (Light | Dark | System), **Become a rider** (or "Switch to rider" once approved), **Terms**, **Privacy**, **Log out** (confirm sheet). Include **Change school**.

## 6.6 Rider mode

**Becoming a rider (setup, 4 steps with progress):**

1. **Profile:** photo upload, phone number, school you deliver at, area you cover.
2. **Vehicle:** option cards (Motorbike, Bicycle, On foot, and so on) and plate number where it applies.
3. **Documents:** upload tiles for **Government ID**, **Driver's licence** and **Photo of you holding your ID**, with camera or library sheet, uploading and uploaded states.
4. **Payout:** bank, account number, account name (resolved automatically).
5. **Application under review:** "Pending approval" warning badge and "We will notify you" text; then **Approved** and **Rejected** variants.

**Rider tabs:**

1. **Home:** greeting, today's earnings card, four stat tiles (Assigned, Picked up, On the way, Done), "Active deliveries" list (each row with its item type badge and top handling tag), empty state "No active deliveries".
2. **Deliveries:** status chips (Assigned, Picked up, On the way, Completed, Cancelled), delivery cards (pickup vendor or seller with logo, drop-off area, amount, cash or paid badge, date). _(new)_ Every card carries the **item type badge** (Food or Product), the **package count** ("2 bags") and the **two most important handling tags** (for example Hot and Keep upright, or Fragile and Heavy). Food cards that are time-sensitive show the **time-sensitive indicator** ("Ready in 6 min, deliver within 20").
3. **Delivery detail:** pickup stop (vendor or seller name, address, call) and drop-off stop (customer area, address, call), payment (collect cash ₦x or already paid), a map, a request-to-cancel link, and one pinned primary button that advances the stage: **Mark as picked up → Start delivery → Mark as delivered** (with a confirm sheet).
   - _(new)_ A **"What you're picking up" card** sits directly under the header, above the stops, so the rider sees it before anything else: the **item type badge**, package count, size, the **item list**, **every handling tag as a chip with its one-line instruction** ("Liquid: keep it level, soup can spill"), and the sender note. Design both variants side by side: a **Food** delivery (Hot, Liquid, Keep upright) and a **Product** delivery (Fragile, Heavy, Bulky).
   - _(new)_ **Pickup checkpoint sheet:** tapping **Mark as picked up** first opens a sheet with the count and tags repeated: a checkbox "I have all {n} bags" and a checkbox "I have read the handling notes", then **Confirm pickup**. It cannot be skipped.
   - _(new)_ While **On the way**, a slim **handling strip** stays pinned under the header with the top tags, so the reminder stays visible.
   - _(new)_ **Large** or **Heavy** items on a rider whose vehicle is Bicycle or On foot show a warning notice: "This may not fit your vehicle."
4. **Delivery done:** success hero, earnings for this job, "Collect ₦x cash" reminder, "Next delivery".
   _(new)_ When a rider has several active deliveries, **food is listed first** (marked time-sensitive) and products below it, and a notice appears if one pickup would leave a food order waiting.
   _(new)_ The **new assignment alert** (push and in-app banner) states the type: "New delivery · Food · Hot · 2 bags".
5. **Earnings:** today and yesterday cards, cash collected, total, a history list (order code, earning, collection, payment type, date), empty state.
6. **Rider profile:** status badge (Approved or Pending), **Vehicle and documents**, **Payout details**, **Notifications**, **Switch to ordering food** (confirm sheet), **Log out**.

---

# 7. PAGE 2: VENDOR APP

## 7.1 Entry and auth

1. **Splash (animated, vendor version)** → **Onboarding slides** (3) → **Welcome** (Log in, and a "Register your shop on the web" link).
2. **Log in:** segmented **Email | Phone**, password, forgot link, fingerprint option.
3. **Fingerprint login** (returning vendor) and **Enable fingerprint** prompt after first login.
4. **Forgot password** → **Check your inbox** → **Reset password** → **Reset success**.
5. **Account state screens:** **Under review** (shop being verified), **Suspended** (reason and contact support), **Session expired** (sign in again).
6. **Terms** and **Privacy** (legal screens).

## 7.2 Home

Greeting with shop name and logo, notifications bell with badge, messages button; a **sales hero** (this week's total counting up, 7-day bar chart with today highlighted); counters (**New orders, On delivery, Delivered**, tap to open Orders); a **"Needs your attention"** list (**plate requests waiting for a response, each with its countdown**, new orders to review, "Verify your shop. Required to get the verified badge"); **quick actions** (Add new food, Manage menu, Track orders, Shop settings).

## 7.3 Orders

- **Orders list:** a **"Needs response"** chip with a count (plate requests waiting), filter chips for delivery status and for payment status, paginated list, order cards (code, date, total, status badge, paid or unpaid badge), empty state.
- **Order detail:** code, date, status badge, customer (name, phone with call button, address), items with variation and price, subtotal, tax, shipping, coupon discount, total, payment method label ("Cash On Delivery"), **Update status** button opening a **status sheet** (radio list: Pending, Confirmed, Picked up, On the way, Delivered, Cancelled) with a confirm step, and a link to chat with the customer.

### Plate requests _(new feature)_

1. **Alert:** a push notification with a sound ("New plate request · ₦4,200"), an in-app banner, a badge on the Orders tab, and a card in Home under "Needs your attention". Design the notification and the banner.
2. **Request detail:** a header with the **countdown (10:00)** and "Needs response" badge; the customer name and mode; the plate lines (photo, item, portion label, quantity, line price); the plate name and note; the total; and two pinned buttons, **Decline** and **Accept**. Accepting asks nothing more and moves the request to "Awaiting payment" with a message "Waiting for the customer to pay or choose cash".
3. **Decline sheet:** a required **radio list of reasons**: Item not available, Shop is too busy, Closing soon or closed, Can't deliver to that area, Combination not possible, Other (short text, 140 characters). Choosing **Item not available** shows a checklist of the plate's items so the vendor ticks the ones that are out; the ticked items are also marked **sold out** in the shop's "Build your own" list. An optional short note. A confirm button "Decline plate".
4. **Result states:** accepted, declined (with the reason recorded), **expired** (the countdown ran out, shown in the list as "Expired, no response"), cancelled by the customer, and payment expired.
5. **Same reason list for normal orders:** when the vendor picks **Cancelled** in the order status sheet, show the same reason sheet before confirming.

## 7.4 Menu

- **Menu:** a segmented switch **Dishes | Build your own**. **Dishes** has a search field, a category filter, rows with 60px thumbnail, name, price, an available or sold-out toggle, edit, and delete with confirm; one **Add dish** button; empty state "No dishes yet".
- **Add food (multi-step with a step bar):** photos, name and description, category, base price and **sizes**, **add-ons**, prep time, **availability window** (time pickers), fulfilment modes and _(new)_ **handling tags** (Hot, Cold, Liquid, Keep upright; pre-filled from the category, for example soup and drinks default to Liquid and Keep upright, and the vendor can change them) so the rider is told how to carry it. Review, save, then a **saved** success screen ("Add another" / "View menu").
- **Build your own** _(new)_: the second side of the Menu tab (the **Dishes | Build your own** switch). A shop-level **toggle** turns the feature on or off. Below it: **shop rules** (minimum number of items, required categories such as "at least one Base"), then the list of **plate items** grouped by category, each row with photo, name, price, portion label, max quantity and a **sold out / available** switch. **Add plate item** form: photo, name, category, price per portion, portion label, max quantity, handling tags, available. Empty state "No plate items yet" with a helper that the floating button stays hidden until at least one item is available.

## 7.5 Money

- **Money:** balance card (available balance, "Withdraw" button), tabs **Earnings** (commission list: order code, admin commission, seller earning, date), **Payments** (amount, method, date), **Withdrawals** (amount, Pending or Paid, date); empty states.
- **Withdraw:** amount field with minimum-withdrawal hint and quick amounts, optional message, bank destination summary, confirm.
- **Withdraw done:** success hero with amount and expected time.

## 7.6 More

Rows: **Shop settings** (name, logo, address, phone), **Shop banners** (drag-to-order image tiles, up to a limit), **Verification** (dynamic form: text, file upload, select, multi-select, radio; status panel: Not started, Under review, Verified, Rejected), **Payout details** (bank, account number, account name auto-resolved, **Cash on delivery** toggle, **Bank payment** toggle), **Notifications**, **Messages**, **Support tickets**, **Appearance**, **Terms**, **Privacy policy**, **Log out**.

- **Messages:** conversation list (customer avatar, last message, unread dot) → **Chat** screen.
- **Notifications:** grouped list with unread state.
- **Support:** ticket list with status badges → **New ticket** (subject, category, message, photo chips) → **Sent** success → **Ticket thread** (bubbles and reply).

---

# 8. DELIVERABLE CHECKLIST (verify before you finish)

- [ ] Page 3 (Design system) was built first and contains every section in part 4.
- [ ] Page 1 contains the entire customer flow **and** the rider flow; Page 2 contains the vendor flow.
- [ ] Every screen sits on pure white `#FFFFFF` and uses the primary `#EB6C1A` as the single main action.
- [ ] The supplied Stufood logo files are used as given (not redrawn), on every splash, welcome, login, app icon and the design-system brand board.
- [ ] One font family (DM Sans) throughout, with tabular figures for money.
- [ ] Animated splash exists for the customer app and the vendor app; both have a 3-slide onboarding slider with Unsplash photos and text.
- [ ] Every data screen has loading, empty and error states; the offline banner, toast, and force-update modal are shown once.
- [ ] Build your plate is complete: floating button, builder, review, waiting, accepted and pay, declined, expired, payment expired and cancelled states, draft handling, the vendor alert, request detail, decline sheet with reasons, and the vendor "Build your own" setup. Everything tagged "New".
- [ ] The customer sees the vendor's decline reason on the declined screen, the notification and the order card.
- [ ] **No products anywhere in the customer or vendor screens** (no product listings, "Add product", stock, product shops, or service shops). The vendor tab bar is exactly Home, Orders, Menu, Money, More.
- [ ] Rider screens show what is being picked up: item type badge, package count, size, item list, handling tags with instructions, sender note, the pickup checkpoint sheet, the pinned handling strip, and both a Food and a Product example.
- [ ] Each flow row has arrows and screen labels. Nothing in sections 6 and 7 is missing.
- [ ] Text is no smaller than 12px (body 14px or more), targets are 44px or more, and white-on-orange text is large and bold only.

Start with Page 3 now. When it is done, summarise what you built, then continue to Page 1 and Page 2.
