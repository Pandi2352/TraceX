import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { AuditLogService } from "./auditLog.service";
import { ApiResponse } from "../../utils/ApiResponse";

export class AuditLogController {
  static list = asyncHandler(async (req: Request, res: Response) => {
    const { search, action, resource, actor, page, limit } = req.query;
    const result = await AuditLogService.list({
      search: search as string,
      action: action as string,
      resource: resource as string,
      actor: actor as string,
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
    });
    ApiResponse.success(res, result, "Audit logs retrieved");
  });
}
