import mongoose, { Schema, Document } from "mongoose";

export interface IProject extends Document {
  name: string;
  description?: string;
  key: string;
  color: string;
  status: "active" | "on_hold" | "archived";
  lead?: mongoose.Types.ObjectId;
  startDate?: Date;
  endDate?: Date;
  tags: string[];
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PROJECT_COLORS = ["#1E5185", "#2A9D8F", "#E07850", "#D88B07", "#1B9C4F", "#8B5CF6", "#EC4899", "#64748B"];

const projectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    key: { type: String, required: true, uppercase: true, trim: true, unique: true },
    color: { type: String, default: PROJECT_COLORS[0] },
    status: { type: String, enum: ["active", "on_hold", "archived"], default: "active" },
    lead: { type: Schema.Types.ObjectId, ref: "User", default: null },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    tags: { type: [String], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export { PROJECT_COLORS };

projectSchema.index({ key: 1 });
projectSchema.index({ status: 1 });
projectSchema.index({ name: "text", description: "text", key: "text" });

export const Project = mongoose.model<IProject>("Project", projectSchema);
