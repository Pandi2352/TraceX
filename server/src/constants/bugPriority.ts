export const BUG_PRIORITY = ["P0", "P1", "P2", "P3"] as const;
export type BugPriority = (typeof BUG_PRIORITY)[number];
