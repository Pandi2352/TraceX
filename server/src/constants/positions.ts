export const POSITIONS = ["frontend", "backend", "fullstack", "devops", "design", "qa"] as const;
export type Position = (typeof POSITIONS)[number];
