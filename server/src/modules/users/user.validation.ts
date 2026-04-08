import { z } from "zod";

export const inviteUserSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  role: z.enum(["admin", "developer", "tester"]),
  position: z.enum(["frontend", "backend", "fullstack", "devops", "design", "qa"]),
  projectIds: z.array(z.string()).optional(),
  tempPassword: z.string().min(8).optional(),
});
