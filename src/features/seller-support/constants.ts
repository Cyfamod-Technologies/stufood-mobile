import { isDemoMode } from "~/demo/flag";

/**
 * Whether the Support tickets feature is shown (More row + screens). The
 * seller API has it (`/seller/support/tickets`), so it is on by default; set
 * `EXPO_PUBLIC_ENABLE_SUPPORT_TICKETS="false"` to hide it.
 */
export const isSupportTicketsEnabled =
  process.env.EXPO_PUBLIC_ENABLE_SUPPORT_TICKETS !== "false";

/**
 * Whether a photo can be attached to a ticket or reply.
 *
 * TODO(backend): Seller\SupportTicketController stores text only. Expected:
 * `attachments` (comma-separated upload ids from /file/image-upload) on
 * `POST /seller/support/tickets` and `POST /seller/support/tickets/{id}/reply`,
 * and `attachments: string[]` (URLs) on each entry of `replies` in
 * `GET /seller/support/tickets/{id}`. Off unless
 * `EXPO_PUBLIC_ENABLE_TICKET_PHOTOS="true"`; demo mode turns it on.
 */
export const isTicketPhotoEnabled =
  process.env.EXPO_PUBLIC_ENABLE_TICKET_PHOTOS === "true" || isDemoMode;

export const MAX_SUBJECT_LENGTH = 120;
export const MAX_MESSAGE_LENGTH = 2000;
/** Seller\SupportTicketController::reply: `reply` min 2 characters. */
export const MIN_REPLY_LENGTH = 2;
