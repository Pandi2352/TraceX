import { Router } from "express";
import authRoutes from "../modules/auth/auth.routes";
import userRoutes from "../modules/users/user.routes";
import profileRoutes from "../modules/profile/profile.routes";
import projectRoutes from "../modules/projects/project.routes";
import bugRoutes from "../modules/bugs/bug.routes";
import notificationRoutes from "../modules/notifications/notification.routes";
import dashboardRoutes from "../modules/dashboard/dashboard.routes";
import auditLogRoutes from "../modules/audit-logs/auditLog.routes";
import aiRoutes from "../modules/ai/ai.routes";

const router = Router();

router.use("/auth", authRoutes);
router.use("/profile", profileRoutes);
router.use("/users", userRoutes);
router.use("/projects", projectRoutes);
router.use("/bugs", bugRoutes);
router.use("/notifications", notificationRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/audit-logs", auditLogRoutes);
router.use("/ai", aiRoutes);

export default router;
