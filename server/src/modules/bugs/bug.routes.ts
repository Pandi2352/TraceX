import { Router } from "express";
import { BugController } from "./bug.controller";
import { validate } from "../../middleware/validate";
import { createBugSchema, updateBugSchema } from "./bug.validation";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";

const router = Router();

router.use(authenticate);

router.post("/", validate(createBugSchema), BugController.create);
router.get("/", BugController.listGlobal);
router.get("/project/:projectId", BugController.listByProject);
router.get("/:id", BugController.getById);
router.get("/:id/activities", BugController.activities);
router.post("/:id/remarks", BugController.addRemark);
router.patch("/:id/assignee", BugController.changeAssignee);
router.patch("/:id", validate(updateBugSchema), BugController.update);
router.delete("/:id", authorize("admin"), BugController.remove);

export default router;
