import { Router } from "express";
import { DashboardController } from "./dashboard.controller";
import { authenticate } from "../../middleware/authenticate";

const router = Router();
router.use(authenticate);
router.get("/", DashboardController.getStats);

export default router;
