import { Request, Response, NextFunction } from "express";
import { verifyLimitedToken } from "../utils/jwt";
import { ApiError } from "../utils/ApiError";

export function limitedTokenAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw ApiError.unauthorized("No token provided");

  const token = header.split(" ")[1];
  try {
    req.user = verifyLimitedToken(token);
    next();
  } catch {
    throw ApiError.unauthorized("Invalid or expired limited token");
  }
}
