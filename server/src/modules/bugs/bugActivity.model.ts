import mongoose, { Schema, Document } from "mongoose";

export interface IBugActivity extends Document {
  bugId: mongoose.Types.ObjectId;
  action: string;
  field?: string;
  oldValue?: string;
  newValue?: string;
  actor: mongoose.Types.ObjectId;
  createdAt: Date;
}

const bugActivitySchema = new Schema<IBugActivity>(
  {
    bugId: { type: Schema.Types.ObjectId, ref: "Bug", required: true },
    action: { type: String, required: true },
    field: { type: String },
    oldValue: { type: String },
    newValue: { type: String },
    actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

bugActivitySchema.index({ bugId: 1, createdAt: -1 });

export const BugActivity = mongoose.model<IBugActivity>("BugActivity", bugActivitySchema);
