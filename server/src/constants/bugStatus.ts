export const BUG_STATUS = ["todo", "in_progress", "in_review", "complete", "closed"] as const;
export type BugStatus = (typeof BUG_STATUS)[number];
