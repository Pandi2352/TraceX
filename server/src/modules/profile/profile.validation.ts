import { z } from "zod";

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  bio: z.string().max(500).optional(),
  location: z.string().max(100).optional(),
  timezone: z.string().max(50).optional(),
  skills: z.array(z.string().max(50)).max(20).optional(),
  links: z.object({
    github: z.string().max(200).optional(),
    linkedin: z.string().max(200).optional(),
    website: z.string().max(200).optional(),
  }).optional(),
  preferences: z.object({
    emailBugAssigned: z.boolean().optional(),
    emailStatusChange: z.boolean().optional(),
    emailNewComment: z.boolean().optional(),
    emailWeeklyDigest: z.boolean().optional(),
    pushBugAssigned: z.boolean().optional(),
    pushStatusChange: z.boolean().optional(),
    pushNewComment: z.boolean().optional(),
    density: z.string().optional(),
    fontSize: z.string().optional(),
    accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  }).optional(),
});
