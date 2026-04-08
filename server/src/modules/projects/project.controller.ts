import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { ProjectService } from "./project.service";
import { ProjectAnalyticsService } from "./project.analytics";
import { ApiResponse } from "../../utils/ApiResponse";
import { AuditLogService } from "../audit-logs/auditLog.service";

export class ProjectController {
  static create = asyncHandler(async (req: Request, res: Response) => {
    const result = await ProjectService.createProject(req.body, req.user!.userId);
    AuditLogService.log({ action: "create", actor: req.user!.userId, resource: "project", resourceId: result._id?.toString(), resourceName: result.name, project: result.name, details: `Project created with key ${result.key}`, ip: req.ip });
    ApiResponse.created(res, result, "Project created successfully");
  });

  static list = asyncHandler(async (req: Request, res: Response) => {
    const { search, status, sort, order, page, limit } = req.query;
    const result = await ProjectService.listProjects({ userId: req.user!.userId, role: req.user!.role, search: search as string, status: status as string, sort: sort as string, order: order as "asc" | "desc", page: page ? parseInt(page as string) : undefined, limit: limit ? parseInt(limit as string) : undefined });
    ApiResponse.success(res, result, "Projects retrieved");
  });

  static getById = asyncHandler(async (req: Request, res: Response) => {
    const result = await ProjectService.getProjectById(req.params.id, req.user!.userId, req.user!.role);
    ApiResponse.success(res, result, "Project details retrieved");
  });

  static update = asyncHandler(async (req: Request, res: Response) => {
    const result = await ProjectService.updateProject(req.params.id, req.body, req.user!.userId, req.user!.role);
    const changes = Object.keys(req.body).filter((k) => k !== "_id").join(", ");
    AuditLogService.log({ action: "update", actor: req.user!.userId, resource: "project", resourceId: req.params.id, resourceName: result.name, project: result.name, details: `Updated: ${changes}`, ip: req.ip });
    ApiResponse.success(res, result, "Project updated");
  });

  static remove = asyncHandler(async (req: Request, res: Response) => {
    await ProjectService.deleteProject(req.params.id, req.user!.userId, req.user!.role);
    AuditLogService.log({ action: "delete", actor: req.user!.userId, resource: "project", resourceId: req.params.id, details: "Project deleted with all bugs and members", ip: req.ip });
    ApiResponse.success(res, null, "Project deleted");
  });

  static getMembers = asyncHandler(async (req: Request, res: Response) => {
    const result = await ProjectService.getMembers(req.params.id);
    ApiResponse.success(res, result, "Project members retrieved");
  });

  static assignMember = asyncHandler(async (req: Request, res: Response) => {
    await ProjectService.assignMember(req.params.id, req.body.userId, req.user!.userId, req.user!.role);
    AuditLogService.log({ action: "member_added", actor: req.user!.userId, resource: "project", resourceId: req.params.id, details: `Member ${req.body.userId} added to project`, ip: req.ip });
    ApiResponse.success(res, null, "Member assigned");
  });

  static removeMember = asyncHandler(async (req: Request, res: Response) => {
    await ProjectService.removeMember(req.params.id, req.params.userId, req.user!.userId, req.user!.role);
    AuditLogService.log({ action: "member_removed", actor: req.user!.userId, resource: "project", resourceId: req.params.id, details: `Member ${req.params.userId} removed from project`, ip: req.ip });
    ApiResponse.success(res, null, "Member removed");
  });

  static analytics = asyncHandler(async (req: Request, res: Response) => {
    const result = await ProjectAnalyticsService.getAnalytics(req.params.id, req.user!.userId, req.user!.role);
    ApiResponse.success(res, result, "Analytics retrieved");
  });
}
