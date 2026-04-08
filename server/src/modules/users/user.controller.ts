import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { UserService } from "./user.service";
import { ApiResponse } from "../../utils/ApiResponse";
import { AuditLogService } from "../audit-logs/auditLog.service";

export class UserController {
  static invite = asyncHandler(async (req: Request, res: Response) => {
    const result = await UserService.inviteUser(req.body);
    AuditLogService.log({ action: "invite", actor: req.user!.userId, resource: "user", resourceId: result.id?.toString(), resourceName: result.name, details: `Invited as ${result.role} (${result.position})`, ip: req.ip });
    ApiResponse.created(res, { user: result, inviteEmailSent: true }, "User invited successfully");
  });

  static list = asyncHandler(async (req: Request, res: Response) => {
    const { search, role, status, page, limit } = req.query;
    const result = await UserService.listUsers({ search: search as string, role: role as string, status: status as string, page: page ? parseInt(page as string) : undefined, limit: limit ? parseInt(limit as string) : undefined });
    ApiResponse.success(res, result, "Users retrieved successfully");
  });

  static deactivate = asyncHandler(async (req: Request, res: Response) => {
    const result = await UserService.deactivateUser(req.params.id);
    AuditLogService.log({ action: "deactivate", actor: req.user!.userId, resource: "user", resourceId: req.params.id, resourceName: result.name, details: `Account deactivated`, ip: req.ip });
    ApiResponse.success(res, result, "User deactivated successfully");
  });

  static activate = asyncHandler(async (req: Request, res: Response) => {
    const result = await UserService.activateUser(req.params.id);
    AuditLogService.log({ action: "activate", actor: req.user!.userId, resource: "user", resourceId: req.params.id, resourceName: result.name, details: `Account reactivated`, ip: req.ip });
    ApiResponse.success(res, result, "User activated successfully");
  });
}
