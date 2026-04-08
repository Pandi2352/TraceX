import mongoose, { Schema, Document } from "mongoose";

export interface IPasswordHistory extends Document {
  user: mongoose.Types.ObjectId;
  password: string;
  createdAt: Date;
}

const passwordHistorySchema = new Schema<IPasswordHistory>({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  password: { type: String, required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });

passwordHistorySchema.index({ user: 1, createdAt: -1 });

export const PasswordHistory = mongoose.model<IPasswordHistory>("PasswordHistory", passwordHistorySchema);
