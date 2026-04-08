import { z } from "zod";

export const createBugSchema = z.object({
  projectId: z.string(),
  title: z.string().min(5).max(200),
  description: z.string().min(10),
  priority: z.enum(["P0", "P1", "P2", "P3"]).default("P2"),
  source: z.enum(["frontend", "backend", "api", "database", "devops", "design", "other"]).default("other"),
  assignee: z.string().optional().nullable(),
  tags: z.array(z.string()).optional(),
  reproductionSteps: z.string().optional(),
  stackTrace: z.string().optional(),
});

export const updateBugSchema = z.object({
  title: z.string().min(5).max(200).optional(),
  description: z.string().min(10).optional(),
  status: z.enum(["todo", "in_progress", "in_review", "complete", "closed"]).optional(),
  priority: z.enum(["P0", "P1", "P2", "P3"]).optional(),
  source: z.enum(["frontend", "backend", "api", "database", "devops", "design", "other"]).optional(),
  assignee: z.string().optional().nullable(),
  tags: z.array(z.string()).optional(),
  reproductionSteps: z.string().optional(),
  stackTrace: z.string().optional(),
});
