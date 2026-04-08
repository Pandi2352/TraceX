import mongoose, { Schema, Document } from "mongoose";

export interface IUserProject extends Document {
  user: mongoose.Types.ObjectId;
  project: mongoose.Types.ObjectId;
  assignedAt: Date;
}

const userProjectSchema = new Schema<IUserProject>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    assignedAt: { type: Date, default: Date.now },
  }
);

userProjectSchema.index({ user: 1, project: 1 }, { unique: true });
userProjectSchema.index({ project: 1 });

export const UserProject = mongoose.model<IUserProject>("UserProject", userProjectSchema);
