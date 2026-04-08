import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { ProfileService } from "./profile.service";
import { ApiResponse } from "../../utils/ApiResponse";

export class ProfileController {
  static getProfile = asyncHandler(async (req: Request, res: Response) => {
    const result = await ProfileService.getProfile(req.user!.userId);
    ApiResponse.success(res, result, "Profile retrieved");
  });

  static getPublicProfile = asyncHandler(async (req: Request, res: Response) => {
    const result = await ProfileService.getPublicProfile(req.params.userId);
    ApiResponse.success(res, result, "Profile retrieved");
  });

  static updateProfile = asyncHandler(async (req: Request, res: Response) => {
    const result = await ProfileService.updateProfile(req.user!.userId, req.body);
    ApiResponse.success(res, result, "Profile updated");
  });
}
