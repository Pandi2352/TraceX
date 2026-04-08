import { Router } from "express";
import { ProfileController } from "./profile.controller";
import { validate } from "../../middleware/validate";
import { updateProfileSchema } from "./profile.validation";
import { authenticate } from "../../middleware/authenticate";

const router = Router();

router.use(authenticate);

router.get("/", ProfileController.getProfile);
router.get("/:userId", ProfileController.getPublicProfile);
router.patch("/", validate(updateProfileSchema), ProfileController.updateProfile);

export default router;
