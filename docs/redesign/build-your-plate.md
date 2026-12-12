# Build your plate

Status: **disabled (code kept)**. Since b16 (2026-12-12) every place that
showed or linked to the feature is commented out with a `DISABLED(plate)`
marker and the plate routes always redirect home, so the env flags
`EXPO_PUBLIC_ENABLE_PLATE_REQUESTS` (vendor) and
`EXPO_PUBLIC_ENABLE_BUILD_PLATE` (customer) no longer turn it on by
themselves. To re-enable, follow the `DISABLED(plate)` notes
(`git grep "DISABLED(plate)"`), then set the flags. The vendor side (requests, decline reasons, Build your own
setup) is built behind a flag on a mock data layer (`src/features/seller-plates`);
the customer side is built behind `EXPO_PUBLIC_ENABLE_BUILD_PLATE` on a mock data layer
(`src/features/customer-plate`, switch to the real routes with `EXPO_PUBLIC_PLATE_API="live"`), and the backend has no endpoints for it yet. The Claude Design prompt in
[claude-design-prompt.md](./claude-design-prompt.md) carries the screen-level
detail; this file is the product rules and the proposed contract.

## What it is

On a restaurant page in the customer app, a floating **Build your plate** button
opens a builder. The customer picks the shop's single items (rice, stew, meat,
sides, drinks) with photo and price, sees the running total, reviews the plate
and sends it to the vendor. The vendor **accepts or declines**. The customer
pays only **after** the vendor accepts, so a declined plate never needs a
refund. A declined plate shows the vendor's reason to the customer.

## Decisions

| #   | Decision                                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------- |
| 1   | **Pay after acceptance.** One flow for online and cash on delivery.                                                 |
| 2   | **One plate per request**, kept separate from the normal cart (a plate never mixes with dishes in the cart).        |
| 3   | **10-minute vendor response window** and **10-minute payment window** after acceptance.                             |
| 4   | **Accept or decline only.** On "Item not available" the vendor ticks the unavailable items. No substitutions in v1. |

## Flow

```
Vendor (once)            Customer                                  Vendor
-------------            --------                                  ------
Turn on "Build your      Restaurant page
own", add plate items      -> floating "Build your plate" button
(and optional rules)       -> Builder (pick items, live total)
                           -> Review plate (name, note, mode)
                           -> "Send to vendor"                  -> alert: push + sound + badge
                           -> Waiting (10:00 countdown)             Needs response (10:00)
                                                                    -> Accept
                                                                    -> Decline (pick a reason)
                           <- Accepted: price locked
                           -> Pay online | Cash on delivery (10:00)
                           -> normal order tracking
                              (confirmed, picked up, on the way, delivered)

Dead ends: declined (reason shown), expired, payment expired, cancelled.
```

## Statuses

New plate-request statuses sit in front of the existing order and delivery
statuses (`OrderStatus` in `src/features/customer-orders/types.ts` and
`DeliveryStatus` in the seller and rider features).

| Status             | Meaning                                                                      | Next                                   |
| ------------------ | ---------------------------------------------------------------------------- | -------------------------------------- |
| `awaiting_vendor`  | Sent, waiting for the vendor (10 min)                                        | accepted, declined, expired, cancelled |
| `awaiting_payment` | Vendor accepted, price locked, customer has 10 min to pay or pick cash       | `confirmed`, payment expired           |
| `confirmed` ...    | Joins the existing chain: preparing, ready, picked up, on the way, delivered | existing                               |
| `declined`         | Vendor said no, with a reason (terminal)                                     | customer edits or reorders             |
| `expired`          | Vendor did not answer in 10 min (terminal)                                   | customer tries again                   |
| `payment_expired`  | Customer did not pay or choose cash in 10 min (terminal)                     | customer builds again                  |
| `cancelled`        | Customer cancelled before the vendor accepted (terminal)                     |                                        |

Pickup and dine-in plates skip the rider steps, like normal orders.

## Rules

- **Entry:** the button shows only when the shop has the feature on **and** at
  least one plate item is available. Shop closed: disabled with the "Opens
  HH:MM" notice. No items: hidden.
- **Builder:** items grouped by category (Base, Stew or soup, Protein, Sides,
  Drinks). Quantity is capped by each item's max. Sold-out items are shown
  dimmed and cannot be added.
- **Validation on send:** at least one item, the shop's required categories
  (for example "at least one Base") and the shop's minimum item count. Items
  re-checked for availability at send time; unavailable lines are flagged and
  block sending.
- **Price lock:** line prices are taken when the plate is sent. Later price
  changes do not affect an open request.
- **Total:** sum of the lines. Delivery fee, discount and coupon are added at
  the payment step, as for normal orders.
- **Draft:** leaving the builder keeps an unfinished plate as a draft per shop
  ("Continue your plate" chip on that restaurant page). Leaving shows a
  "Discard your plate?" confirm.
- **Customer cancel:** allowed until the vendor accepts. After acceptance the
  customer can only let the payment window lapse.
- **Edit after decline:** "Edit plate" reopens the builder with the same
  selections and the unavailable items flagged.

## Vendor setup

A **Build your own** side of the vendor Menu tab (switch
**Dishes | Build your own**):

- Shop-level on/off toggle.
- Shop rules: minimum number of items, required categories.
- Plate items, each with photo, name, category, price per portion, portion label
  ("1 scoop", "1 piece"), max quantity, handling tags and an
  available/sold-out switch.

## Rider handling

An accepted plate becomes a normal **food** delivery. The rider is told how to
carry it (see "Platform scope" in [architecture.md](../architecture.md)): the
handling tags of the plate items are merged (any item tagged Liquid makes the
whole plate Liquid and Keep upright), and the package count defaults to one
package per category on the plate, which the vendor can adjust when accepting.

## Decline reasons (one shared list)

The list is also shown when a vendor cancels **any** order, so customers always
see why.

| Reason                     | Extra input                                                       |
| -------------------------- | ----------------------------------------------------------------- |
| Item not available         | Vendor ticks the unavailable items; they are also marked sold out |
| Shop is too busy           |                                                                   |
| Closing soon or closed     |                                                                   |
| Can't deliver to that area |                                                                   |
| Combination not possible   |                                                                   |
| Other                      | Short text, up to 140 characters                                  |

A reason is required. An optional short vendor note can accompany any of them.

## Notifications

| Who      | When                                   | Content                                                                                |
| -------- | -------------------------------------- | -------------------------------------------------------------------------------------- |
| Vendor   | Plate sent                             | Push + sound + in-app banner + Orders badge + Home card ("New plate request · ₦4,200") |
| Customer | Accepted                               | "{Vendor} accepted your plate. Pay within 10 minutes."                                 |
| Customer | Declined                               | "{Vendor} couldn't make your plate" + the reason                                       |
| Customer | Expired                                | "{Vendor} didn't respond"                                                              |
| Customer | Payment expired                        | "Payment time ran out, your plate was cancelled"                                       |
| Vendor   | Customer cancelled, or payment expired | Request closes in their list                                                           |

## Proposed backend contract

These routes are proposals (the same status as the `/food/*` routes in the
customer app). Mark each `TODO(backend)` in the feature's `api.ts` when it is
built.

| Side     | Route                                      | Purpose                                                |
| -------- | ------------------------------------------ | ------------------------------------------------------ |
| Customer | `GET /food/vendors/{id}/plate-items`       | Plate items, categories and the shop's rules           |
| Customer | `POST /food/plate-requests`                | Send a plate (lines, note, mode, address)              |
| Customer | `GET /food/plate-requests/{id}`            | Status, countdowns, decline reason                     |
| Customer | `POST /food/plate-requests/{id}/cancel`    | Cancel while awaiting the vendor                       |
| Customer | `POST /food/plate-requests/{id}/pay`       | Choose online or cash; becomes a normal order          |
| Vendor   | `GET /seller/plate-requests`               | List, with a "needs response" filter                   |
| Vendor   | `POST /seller/plate-requests/{id}/accept`  | Accept and lock the price                              |
| Vendor   | `POST /seller/plate-requests/{id}/decline` | `{ reason, item_ids?, note? }`                         |
| Vendor   | `GET/POST/PUT/DELETE /seller/plate-items`  | Manage plate items                                     |
| Vendor   | `GET/PUT /seller/plate-settings`           | Feature toggle and rules                               |
| Both     | Order cancel (vendor)                      | Accepts the same `{ reason, note? }` for normal orders |

Server-side needs: a scheduled job that expires requests after 10 minutes and
payment windows after 10 minutes, push notifications to both sides, and
re-checking item availability and prices on send.

## Out of scope for v1

Substitutions or counter-offers from the vendor, several plates in one request,
mixing a plate with cart dishes, saved or favourite plates, and a vendor
auto-accept setting.

## Design

Screens, states and the new components (floating button, plate item row, plate
total bar, countdown, request status banner, decline sheet) are specified in
the design prompt, section 6.2b (customer) and section 7.3 (vendor).
