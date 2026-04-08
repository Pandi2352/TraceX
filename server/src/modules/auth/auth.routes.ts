import { Router } from "express";
import { AuthController } from "./auth.controller";
import { validate } from "../../middleware/validate";
import { authenticate } from "../../middleware/authenticate";
import { limitedTokenAuth } from "../../middleware/limitedToken";
import { authLimiter } from "../../middleware/rateLimiter";
import { seedSchema, loginSchema, changePasswordSchema, forgotPasswordSchema, resetPasswordSchema } from "./auth.validation";

const router = Router();

router.post("/seed", validate(seedSchema), AuthController.seed);
router.post("/login", authLimiter, validate(loginSchema), AuthController.login);
router.post("/change-password", limitedTokenAuth, validate(changePasswordSchema), AuthController.changePassword);
router.post("/refresh", AuthController.refresh);
router.post("/logout", authenticate, AuthController.logout);
router.post("/forgot-password", validate(forgotPasswordSchema), AuthController.forgotPassword);
router.post("/reset-password", validate(resetPasswordSchema), AuthController.resetPassword);

export default router;
