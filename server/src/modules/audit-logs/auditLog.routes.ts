import { Router } from "express";
import { AuditLogController } from "./auditLog.controller";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";

const router = Router();

router.use(authenticate);
router.use(authorize("admin"));

router.get("/", AuditLogController.list);

export default router;
