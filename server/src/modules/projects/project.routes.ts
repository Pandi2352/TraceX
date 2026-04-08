import { Router } from "express";
import { ProjectController } from "./project.controller";
import { validate } from "../../middleware/validate";
import { createProjectSchema, updateProjectSchema, assignMembersSchema } from "./project.validation";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";

const router = Router();

router.use(authenticate);

router.post("/", validate(createProjectSchema), ProjectController.create);
router.get("/", ProjectController.list);
router.get("/:id", ProjectController.getById);
router.patch("/:id", validate(updateProjectSchema), ProjectController.update);
router.delete("/:id", authorize("admin"), ProjectController.remove);

// Analytics
router.get("/:id/analytics", ProjectController.analytics);

// Members
router.get("/:id/members", ProjectController.getMembers);
router.post("/:id/members", validate(assignMembersSchema), ProjectController.assignMember);
router.delete("/:id/members/:userId", ProjectController.removeMember);

export default router;
