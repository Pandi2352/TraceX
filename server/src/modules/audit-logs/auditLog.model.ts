import mongoose, { Schema, Document } from "mongoose";

export interface IAuditLog extends Document {
  action: string;
  actor: mongoose.Types.ObjectId;
  resource: string;
  resourceId?: string;
  resourceName?: string;
  project?: string;
  details: string;
  ip?: string;
  createdAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    action: { type: String, required: true },
    actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    resource: { type: String, required: true },
    resourceId: { type: String },
    resourceName: { type: String },
    project: { type: String },
    details: { type: String, default: "" },
    ip: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ actor: 1, createdAt: -1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ resource: 1 });

export const AuditLog = mongoose.model<IAuditLog>("AuditLog", auditLogSchema);
