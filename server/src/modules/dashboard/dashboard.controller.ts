import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { DashboardService } from "./dashboard.service";
import { ApiResponse } from "../../utils/ApiResponse";

export class DashboardController {
  static getStats = asyncHandler(async (req: Request, res: Response) => {
    const result = await DashboardService.getStats(req.user!.userId, req.user!.role);
    ApiResponse.success(res, result, "Dashboard stats retrieved");
  });
}
