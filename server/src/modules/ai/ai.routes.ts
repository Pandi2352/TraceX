import { Router } from "express";
import { AIController } from "./ai.controller";
import { authenticate } from "../../middleware/authenticate";

const router = Router();
router.use(authenticate);

router.post("/chat", AIController.chat);
router.post("/quick-action", AIController.quickAction);

export default router;
