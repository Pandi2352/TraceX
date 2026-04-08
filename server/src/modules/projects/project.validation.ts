import { z } from "zod";

export const createProjectSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  key: z.string().min(2).max(10).toUpperCase(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  lead: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  tags: z.array(z.string().max(30)).max(10).optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  status: z.enum(["active", "on_hold", "archived"]).optional(),
  lead: z.string().nullable().optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  tags: z.array(z.string().max(30)).max(10).optional(),
});

export const assignMembersSchema = z.object({
  userId: z.string(),
});

export const projectQuerySchema = z.object({
  search: z.string().optional(),
  status: z.enum(["active", "on_hold", "archived", "all"]).optional(),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
});
