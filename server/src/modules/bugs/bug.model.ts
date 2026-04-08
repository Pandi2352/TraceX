import mongoose, { Schema, Document } from "mongoose";

export interface IBug extends Document {
  projectId: mongoose.Types.ObjectId;
  bugKey: string; // E.g., TRX-1
  title: string;
  description: string;
  status: "todo" | "in_progress" | "in_review" | "complete" | "closed";
  priority: "P0" | "P1" | "P2" | "P3";
  source: "frontend" | "backend" | "api" | "database" | "devops" | "design" | "other";
  assignee?: mongoose.Types.ObjectId;
  reporter: mongoose.Types.ObjectId;
  tags: string[];
  reproductionSteps?: string;
  stackTrace?: string;
  remarks: { text: string; author: mongoose.Types.ObjectId; createdAt: Date }[];
  createdAt: Date;
  updatedAt: Date;
}

const bugSchema = new Schema<IBug>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    bugKey: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    status: { 
      type: String, 
      enum: ["todo", "in_progress", "in_review", "complete", "closed"], 
      default: "todo" 
    },
    priority: { 
      type: String, 
      enum: ["P0", "P1", "P2", "P3"], 
      default: "P2" 
    },
    source: { 
      type: String, 
      enum: ["frontend", "backend", "api", "database", "devops", "design", "other"], 
      default: "other" 
    },
    assignee: { type: Schema.Types.ObjectId, ref: "User" },
    reporter: { type: Schema.Types.ObjectId, ref: "User", required: true },
    tags: [{ type: String, trim: true }],
    reproductionSteps: { type: String, default: "" },
    stackTrace: { type: String, default: "" },
    remarks: [{
      text: { type: String, required: true },
      author: { type: Schema.Types.ObjectId, ref: "User", required: true },
      createdAt: { type: Date, default: Date.now },
    }],
  },
  { timestamps: true }
);

bugSchema.index({ projectId: 1, status: 1 });
bugSchema.index({ projectId: 1, priority: 1 });
bugSchema.index({ projectId: 1, source: 1 });
bugSchema.index({ projectId: 1, createdAt: -1 });
bugSchema.index({ bugKey: 1 });
bugSchema.index({ assignee: 1, status: 1 });
bugSchema.index({ reporter: 1 });
bugSchema.index({ status: 1, updatedAt: -1 });

export const Bug = mongoose.model<IBug>("Bug", bugSchema);
