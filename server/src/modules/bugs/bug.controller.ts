import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { BugService } from "./bug.service";
import { ApiResponse } from "../../utils/ApiResponse";
import { AuditLogService } from "../audit-logs/auditLog.service";

export class BugController {
  static create = asyncHandler(async (req: Request, res: Response) => {
    const result = await BugService.createBug(req.body, req.user!.userId, req.user!.role);
    AuditLogService.log({ action: "create", actor: req.user!.userId, resource: "bug", resourceId: result._id?.toString(), resourceName: result.bugKey + ": " + result.title, details: `New bug reported [${result.priority}]`, ip: req.ip });
    ApiResponse.created(res, result, "Bug reported successfully");
  });

  static listByProject = asyncHandler(async (req: Request, res: Response) => {
    const { search, status, priority, source, assignee, page, limit } = req.query;
    const result = await BugService.getBugsByProject(req.params.projectId, { search: search as string, status: status as string, priority: priority as string, source: source as string, assignee: assignee as string, page: page ? parseInt(page as string) : undefined, limit: limit ? parseInt(limit as string) : undefined }, req.user!.userId, req.user!.role);
    ApiResponse.success(res, result, "Project bugs retrieved");
  });

  static listGlobal = asyncHandler(async (req: Request, res: Response) => {
    const { search, status, priority, source, assignee, projectId, page, limit } = req.query;
    const result = await BugService.getGlobalBugs({ search: search as string, status: status as string, priority: priority as string, source: source as string, assignee: assignee as string, projectId: projectId as string, page: page ? parseInt(page as string) : undefined, limit: limit ? parseInt(limit as string) : undefined }, req.user!.userId, req.user!.role);
    ApiResponse.success(res, result, "Global bugs retrieved");
  });

  static getById = asyncHandler(async (req: Request, res: Response) => {
    const result = await BugService.getBugById(req.params.id, req.user!.userId, req.user!.role);
    ApiResponse.success(res, result, "Bug details retrieved");
  });

  static update = asyncHandler(async (req: Request, res: Response) => {
    const result = await BugService.updateBug(req.params.id, req.body, req.user!.userId, req.user!.role);
    const changes = Object.keys(req.body).join(", ");
    AuditLogService.log({ action: "update", actor: req.user!.userId, resource: "bug", resourceId: req.params.id, resourceName: result?.bugKey, details: `Updated: ${changes}`, ip: req.ip });
    ApiResponse.success(res, result, "Bug updated");
  });

  static remove = asyncHandler(async (req: Request, res: Response) => {
    await BugService.deleteBug(req.params.id, req.user!.userId, req.user!.role);
    AuditLogService.log({ action: "delete", actor: req.user!.userId, resource: "bug", resourceId: req.params.id, details: "Bug deleted", ip: req.ip });
    ApiResponse.success(res, null, "Bug deleted");
  });

  static activities = asyncHandler(async (req: Request, res: Response) => {
    const result = await BugService.getActivities(req.params.id, req.user!.userId, req.user!.role);
    ApiResponse.success(res, result, "Bug activities retrieved");
  });

  static addRemark = asyncHandler(async (req: Request, res: Response) => {
    const result = await BugService.addRemark(req.params.id, req.body.text, req.user!.userId, req.user!.role);
    AuditLogService.log({ action: "remark", actor: req.user!.userId, resource: "bug", resourceId: req.params.id, resourceName: result?.bugKey, details: `Remark added`, ip: req.ip });
    ApiResponse.success(res, result, "Remark added");
  });

  static changeAssignee = asyncHandler(async (req: Request, res: Response) => {
    const result = await BugService.changeAssignee(req.params.id, req.body.assignee, req.user!.userId, req.user!.role);
    AuditLogService.log({ action: "assign", actor: req.user!.userId, resource: "bug", resourceId: req.params.id, resourceName: result?.bugKey, details: `Assignee changed`, ip: req.ip });
    ApiResponse.success(res, result, "Assignee updated");
  });
}
