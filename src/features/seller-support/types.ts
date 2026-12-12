/** Ticket state shown as a badge: Pending (red), Open (neutral), Solved. */
export type TicketStatus = "pending" | "open" | "solved";

/** One row of the ticket list. */
export interface TicketSummary {
  id: number;
  /** Reference shown as "#<code>" (the ticket id: the API has no code). */
  code: string;
  subject: string;
  status: TicketStatus;
  /** ISO or `Y-m-d H:i:s` (converted from the API's `d-m-Y`). */
  created_at: string;
}

/** One message of a ticket thread (the first one is the ticket details). */
export interface TicketMessage {
  id: number;
  body: string;
  /** True for a reply from Stuqet support, false for the seller. */
  from_support: boolean;
  sender_name?: string | null;
  /** Photo URLs. */
  attachments: string[];
  created_at: string;
}

export interface Ticket extends TicketSummary {
  messages: TicketMessage[];
}

export interface CreateTicketPayload {
  subject: string;
  details: string;
  /** Upload id of the optional photo (from /file/image-upload). Only sent
   * while photos are enabled (TODO(backend): the API ignores it). */
  attachments: string | null;
}

export interface CreatedTicket {
  id: number;
  code: string;
}

export interface ReplyPayload {
  ticketId: number;
  reply: string;
  /** Upload id of the optional photo. */
  attachments: string | null;
}

/** One row of GET /seller/support/tickets (and the created ticket). */
export interface RawTicketRow {
  /** Numeric id sent as a string. */
  id: string | number;
  subject: string;
  /** `d-m-Y`. */
  date: string;
  /** "Open", "Pending" or "Solved". */
  status: string;
}

/** One entry of `replies` in GET /seller/support/tickets/{id}. */
export interface RawTicketReply {
  /** 0 for the opening message (the ticket details). */
  id: number;
  author: string;
  /** True when the signed-in seller wrote it. */
  mine: boolean;
  /** `d-m-Y H:i`. */
  when: string;
  text: string;
  /** TODO(backend): photo URLs; not sent by the API today. */
  attachments?: string[];
}

export interface RawTicketDetail extends RawTicketRow {
  replies: RawTicketReply[];
}

/** The ticket list (the API returns every ticket at once, no pagination). */
export interface TicketPage {
  data: TicketSummary[];
  meta?: { current_page: number; last_page: number; total: number };
}
