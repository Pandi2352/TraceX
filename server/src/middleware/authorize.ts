import { Request, Response, NextFunction } from "express";
import { Role } from "../constants";
import { ApiError } from "../utils/ApiError";

export function authorize(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!roles.includes(req.user.role as Role)) {
      throw ApiError.forbidden("You don't have permission to perform this action");
    }
    next();
  };
}
