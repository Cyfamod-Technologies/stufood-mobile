import { axiosPrivate } from "~/lib/config/axios";
import type {
  RawNotificationList,
  RawUnreadResponse,
  SellerNotification,
} from "./types";
import { toNotification, unwrapNotifications } from "./utils";

// Shared routes (routes/api.php, NotificationController); sellers use them too.
const NotificationsService = {
  /**
   * GET /all-notification: every notification, each with `read_at` (ISO, or
   * null while unread). Reading the list does not mark anything as read; the
   * screen calls `markAllRead` afterwards.
   */
  getAll: async (): Promise<SellerNotification[]> => {
    const all =
      await axiosPrivate.get<RawNotificationList>("/all-notification");
    const rows = unwrapNotifications(all.data.data);

    // Backends older than `read_at` on the resource: ask for the unread ids.
    let unreadIds: Set<string>;
    if (rows.length === 0 || rows.every((row) => "read_at" in row)) {
      unreadIds = new Set(
        rows.filter((row) => !row.read_at).map((row) => row.id),
      );
    } else {
      const unread = await axiosPrivate.get<RawUnreadResponse>(
        "/unread-notifications",
      );
      unreadIds = new Set(
        unwrapNotifications(unread.data.data).map((n) => n.id),
      );
    }
    return rows.map((raw) => toNotification(raw, unreadIds));
  },

  getUnreadCount: async (): Promise<number> => {
    const { data } = await axiosPrivate.get<RawUnreadResponse>(
      "/unread-notifications",
    );
    return data.count ?? 0;
  },

  /** GET /notifications/mark-as-read: marks every unread notification read. */
  markAllRead: async (): Promise<void> => {
    await axiosPrivate.get("/notifications/mark-as-read");
  },
};

export default NotificationsService;
