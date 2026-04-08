import { Notification } from "./notification.model";
import { User } from "../users/user.model";
import { sendNotificationEmail } from "../../utils/email";
import { config } from "../../config";
import { logger } from "../../config/logger";

interface CreateNotif {
  recipient: string;
  type: string;
  title: string;
  message: string;
  data?: { bugId?: string; bugKey?: string; projectId?: string; projectName?: string };
  actor?: string;
}

// Map notification type → user preference field for email
const emailPrefMap: Record<string, string> = {
  bug_assigned: "emailBugAssigned",
  status_change: "emailStatusChange",
  remark: "emailNewComment",
};

// Map notification type → user preference field for push (in-app)
const pushPrefMap: Record<string, string> = {
  bug_assigned: "pushBugAssigned",
  status_change: "pushStatusChange",
  remark: "pushNewComment",
};

export class NotificationService {
  static async create(payload: CreateNotif) {
    const recipient = await User.findById(payload.recipient).select("name email preferences").lean();
    if (!recipient) return null;

    const prefs = recipient.preferences || {};

    // Check push preference — create in-app notification
    const pushPrefKey = pushPrefMap[payload.type];
    const pushEnabled = pushPrefKey ? (prefs as any)[pushPrefKey] !== false : true;

    let notification = null;
    if (pushEnabled) {
      notification = await Notification.create(payload);
    }

    // Check email preference — send email
    const emailPrefKey = emailPrefMap[payload.type];
    const emailEnabled = emailPrefKey ? (prefs as any)[emailPrefKey] !== false : false;

    if (emailEnabled && recipient.email) {
      const bugUrl = payload.data?.bugId && payload.data?.projectId
        ? `${config.clientUrl}/projects/${payload.data.projectId}/bugs`
        : undefined;

      const actorName = payload.actor
        ? (await User.findById(payload.actor).select("name").lean())?.name || "Someone"
        : "TraceX";

      let emailBody = "";
      switch (payload.type) {
        case "bug_assigned":
          emailBody = `<strong>${actorName}</strong> assigned a bug to you:<br><br><strong>${payload.data?.bugKey}</strong>: ${payload.message}${payload.data?.projectName ? `<br><span style="color: #8B909A;">Project: ${payload.data.projectName}</span>` : ""}`;
          break;
        case "status_change":
          emailBody = `${payload.title}<br><br><strong>${payload.data?.bugKey}</strong>: ${payload.message}<br><span style="color: #8B909A;">Changed by ${actorName}</span>${payload.data?.projectName ? `<br><span style="color: #8B909A;">Project: ${payload.data.projectName}</span>` : ""}`;
          break;
        case "remark":
          emailBody = `<strong>${actorName}</strong> added a remark on a bug you're involved with:<br><br><strong>${payload.data?.bugKey}</strong>: ${payload.message}${payload.data?.projectName ? `<br><span style="color: #8B909A;">Project: ${payload.data.projectName}</span>` : ""}`;
          break;
        default:
          emailBody = payload.message;
      }

      sendNotificationEmail(
        recipient.email,
        recipient.name,
        payload.title,
        emailBody,
        bugUrl
      ).catch((err) => logger.error("Email notification failed", err));
    }

    return notification;
  }

  static async list(userId: string, opts: { read?: string; page?: number; limit?: number } = {}) {
    const { read, page = 1, limit = 15 } = opts;
    const skip = (page - 1) * limit;

    const filter: any = { recipient: userId };
    if (read === "true") filter.read = true;
    if (read === "false") filter.read = false;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .populate("actor", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Notification.countDocuments(filter),
      Notification.countDocuments({ recipient: userId, read: false }),
    ]);

    return {
      items: notifications,
      unreadCount,
      pagination: {
        total, page, limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }

  static async markRead(id: string, userId: string) {
    await Notification.findOneAndUpdate({ _id: id, recipient: userId }, { read: true });
  }

  static async markAllRead(userId: string) {
    await Notification.updateMany({ recipient: userId, read: false }, { read: true });
  }

  static async getUnreadCount(userId: string) {
    return Notification.countDocuments({ recipient: userId, read: false });
  }

  static async remove(id: string, userId: string) {
    await Notification.findOneAndDelete({ _id: id, recipient: userId });
  }
}
