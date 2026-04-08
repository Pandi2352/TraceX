import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { NotificationService } from "./notification.service";
import { ApiResponse } from "../../utils/ApiResponse";

export class NotificationController {
  static list = asyncHandler(async (req: Request, res: Response) => {
    const { read, page, limit } = req.query;
    const result = await NotificationService.list(req.user!.userId, {
      read: read as string,
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
    });
    ApiResponse.success(res, result, "Notifications retrieved");
  });

  static markRead = asyncHandler(async (req: Request, res: Response) => {
    await NotificationService.markRead(req.params.id, req.user!.userId);
    ApiResponse.success(res, null, "Marked as read");
  });

  static markAllRead = asyncHandler(async (req: Request, res: Response) => {
    await NotificationService.markAllRead(req.user!.userId);
    ApiResponse.success(res, null, "All marked as read");
  });

  static unreadCount = asyncHandler(async (req: Request, res: Response) => {
    const count = await NotificationService.getUnreadCount(req.user!.userId);
    ApiResponse.success(res, { count }, "Unread count retrieved");
  });

  static remove = asyncHandler(async (req: Request, res: Response) => {
    await NotificationService.remove(req.params.id, req.user!.userId);
    ApiResponse.success(res, null, "Notification deleted");
  });
}
