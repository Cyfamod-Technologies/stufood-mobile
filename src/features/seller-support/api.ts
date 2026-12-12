import { axiosPrivate } from "~/lib/config/axios";
import { isTicketPhotoEnabled } from "./constants";
import type {
  CreatedTicket,
  CreateTicketPayload,
  RawTicketDetail,
  RawTicketRow,
  ReplyPayload,
  Ticket,
  TicketPage,
  TicketSummary,
} from "./types";
import { fromApiDate, toStatus } from "./utils";

// Seller support tickets (routes/api_seller.php, Seller\SupportTicketController,
// seller-checked). The list is not paginated, ids come back as strings, the
// ticket thread is not wrapped in `data`, and dates are `d-m-Y` /
// `d-m-Y H:i`; everything is mapped to the view models in types.ts here.
//
// TODO(backend): the API stores no attachments. The app sends the upload id of
// an optional photo as `attachments` (ignored today) and shows `attachments`
// (photo URLs) on replies when present; the photo buttons stay hidden unless
// EXPO_PUBLIC_ENABLE_TICKET_PHOTOS is "true" (demo mode turns them on).

function toSummary(row: RawTicketRow): TicketSummary {
  return {
    id: Number(row.id),
    // No public ticket code in the API: the id is the reference.
    code: String(row.id),
    subject: row.subject,
    status: toStatus(row.status),
    created_at: fromApiDate(row.date),
  };
}

const SupportService = {
  // GET /seller/support/tickets -> { data: [{ id, subject, date, status }] }
  getTickets: async (_page: number): Promise<TicketPage> => {
    const { data } = await axiosPrivate.get<{ data: RawTicketRow[] }>(
      "/seller/support/tickets",
    );
    return { data: (data.data ?? []).map(toSummary) };
  },

  // GET /seller/support/tickets/{id} -> { id, subject, date, status, replies }
  // (replies oldest first; the first one is the ticket details).
  getTicket: async (id: number): Promise<Ticket> => {
    const { data } = await axiosPrivate.get<RawTicketDetail>(
      `/seller/support/tickets/${id}`,
    );
    return {
      ...toSummary(data),
      messages: (data.replies ?? []).map((reply, index) => ({
        // Reply ids are unique except the opening message (id 0).
        id: reply.id === 0 ? -1 - index : reply.id,
        body: reply.text,
        from_support: !reply.mine,
        sender_name: reply.mine ? null : reply.author || null,
        attachments: reply.attachments ?? [],
        created_at: fromApiDate(reply.when),
      })),
    };
  },

  // POST /seller/support/tickets { subject (3-120), details (10-2000) }
  //   -> 201 { result: true, data: { id, subject, date, status } }
  createTicket: async (
    payload: CreateTicketPayload,
  ): Promise<CreatedTicket> => {
    const { data } = await axiosPrivate.post<{ data: RawTicketRow }>(
      "/seller/support/tickets",
      {
        subject: payload.subject,
        details: payload.details,
        ...(isTicketPhotoEnabled && payload.attachments
          ? { attachments: payload.attachments }
          : {}),
      },
    );
    return { id: Number(data.data.id), code: String(data.data.id) };
  },

  // POST /seller/support/tickets/{id}/reply { reply (2-2000) }
  //   -> { result: true, message: "Reply saved" }
  replyToTicket: async ({
    ticketId,
    reply,
    attachments,
  }: ReplyPayload): Promise<void> => {
    await axiosPrivate.post(`/seller/support/tickets/${ticketId}/reply`, {
      reply,
      ...(isTicketPhotoEnabled && attachments ? { attachments } : {}),
    });
  },
};

export default SupportService;
