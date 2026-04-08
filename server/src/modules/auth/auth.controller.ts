import { Request, Response } from "express";
import { AuthService } from "./auth.service";
import { ApiResponse } from "../../utils/ApiResponse";
import { asyncHandler } from "../../utils/asyncHandler";
import { AuditLogService } from "../audit-logs/auditLog.service";

export class AuthController {
  static seed = asyncHandler(async (req: Request, res: Response) => {
    const result = await AuthService.seed(req.body);
    res.cookie("refreshToken", result.refreshToken, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", maxAge: 30 * 24 * 60 * 60 * 1000 });
    AuditLogService.log({ action: "seed", actor: result.user.id, resource: "user", resourceId: result.user.id, resourceName: result.user.name, details: "Admin account seeded", ip: req.ip });
    ApiResponse.created(res, result, "Admin seeded successfully");
  });

  static login = asyncHandler(async (req: Request, res: Response) => {
    const result = await AuthService.login(req.body.email, req.body.password);
    if (result.refreshToken) {
      res.cookie("refreshToken", result.refreshToken, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", maxAge: 30 * 24 * 60 * 60 * 1000 });
    }
    AuditLogService.log({ action: "login", actor: result.user.id, resource: "session", resourceName: req.headers["user-agent"]?.slice(0, 50) || "Unknown", details: `Logged in from ${req.ip}`, ip: req.ip });
    ApiResponse.success(res, result, "Login successful");
  });

  static changePassword = asyncHandler(async (req: Request, res: Response) => {
    const result = await AuthService.changePassword(req.user!.userId, req.body.currentPassword, req.body.newPassword);
    res.cookie("refreshToken", result.refreshToken, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", maxAge: 30 * 24 * 60 * 60 * 1000 });
    AuditLogService.log({ action: "password_changed", actor: req.user!.userId, resource: "user", resourceId: req.user!.userId, resourceName: result.user.name, details: "Password changed", ip: req.ip });
    ApiResponse.success(res, result, "Password changed successfully");
  });

  static refresh = asyncHandler(async (req: Request, res: Response) => {
    const token = req.cookies?.refreshToken || req.body.refreshToken;
    if (!token) return ApiResponse.error(res, "No refresh token", 401);
    const result = await AuthService.refresh(token);
    ApiResponse.success(res, result, "Token refreshed");
  });

  static logout = asyncHandler(async (req: Request, res: Response) => {
    const refreshToken = req.cookies?.refreshToken;
    await AuthService.logout(req.user!.userId, refreshToken);
    res.clearCookie("refreshToken");
    AuditLogService.log({ action: "logout", actor: req.user!.userId, resource: "session", details: "Logged out", ip: req.ip });
    ApiResponse.success(res, null, "Logged out");
  });

  static forgotPassword = asyncHandler(async (req: Request, res: Response) => {
    await AuthService.forgotPassword(req.body.email);
    ApiResponse.success(res, null, "If the email exists, a reset link has been sent");
  });

  static resetPassword = asyncHandler(async (req: Request, res: Response) => {
    await AuthService.resetPassword(req.body.token, req.body.newPassword);
    ApiResponse.success(res, null, "Password reset successful");
  });
}
