import { Router } from "express";
import { UserController } from "./user.controller";
import { validate } from "../../middleware/validate";
import { inviteUserSchema } from "./user.validation";
import { authenticate } from "../../middleware/authenticate";

const router = Router();

// Temporarily relying on just basic authentication until Role-Based auth middleware is fully hooked up
router.use(authenticate);

// Admin-only endpoints. (TODO: Add requireAdmin middleware to these)
router.post("/invite", validate(inviteUserSchema), UserController.invite);
router.get("/", UserController.list);
router.patch("/:id/deactivate", UserController.deactivate);
router.patch("/:id/activate", UserController.activate);

export default router;
