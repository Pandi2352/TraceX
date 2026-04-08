export const ROLES = ["admin", "developer", "tester"] as const;
export type Role = (typeof ROLES)[number];
