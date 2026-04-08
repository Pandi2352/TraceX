import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { AIService } from "./ai.service";
import { ApiResponse } from "../../utils/ApiResponse";

export class AIController {
  static chat = asyncHandler(async (req: Request, res: Response) => {
    const { message, history } = req.body;
    if (!message || typeof message !== "string") {
      return ApiResponse.error(res, "Message is required", 400);
    }
    const result = await AIService.chat(req.user!.userId, req.user!.role, message, history || []);
    ApiResponse.success(res, result, "AI response generated");
  });

  static quickAction = asyncHandler(async (req: Request, res: Response) => {
    const { action } = req.body;
    if (!action) {
      return ApiResponse.error(res, "Action is required", 400);
    }
    const result = await AIService.quickAction(req.user!.userId, req.user!.role, action);
    ApiResponse.success(res, result, "Quick action completed");
  });
}
