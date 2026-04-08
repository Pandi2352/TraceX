export const BUG_SOURCE = ["frontend", "backend", "api", "database", "devops", "design", "other"] as const;
export type BugSource = (typeof BUG_SOURCE)[number];
