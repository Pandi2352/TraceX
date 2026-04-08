export const USER_STATUS = ["invited", "active", "inactive"] as const;
export type UserStatus = (typeof USER_STATUS)[number];
