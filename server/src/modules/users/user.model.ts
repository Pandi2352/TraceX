import mongoose, { Schema, Document } from "mongoose";
import { ROLES, POSITIONS, USER_STATUS } from "../../constants";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: string;
  position: string;
  status: string;
  mustChangePassword: boolean;
  bio?: string;
  location?: string;
  timezone: string;
  avatarUrl?: string;
  skills: string[];
  links: { github?: string; linkedin?: string; website?: string };
  preferences: {
    emailBugAssigned: boolean;
    emailStatusChange: boolean;
    emailNewComment: boolean;
    emailWeeklyDigest: boolean;
    pushBugAssigned: boolean;
    pushStatusChange: boolean;
    pushNewComment: boolean;
    density: string;
    fontSize: string;
  };
  lastActive?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true },
    position: { type: String, enum: POSITIONS, required: true },
    status: { type: String, enum: USER_STATUS, default: "invited" },
    mustChangePassword: { type: Boolean, default: true },
    bio: { type: String, default: "" },
    location: { type: String, default: "" },
    timezone: { type: String, default: "Asia/Kolkata" },
    avatarUrl: { type: String, default: "" },
    skills: { type: [String], default: [] },
    links: {
      github: { type: String, default: "" },
      linkedin: { type: String, default: "" },
      website: { type: String, default: "" },
    },
    preferences: {
      emailBugAssigned: { type: Boolean, default: true },
      emailStatusChange: { type: Boolean, default: true },
      emailNewComment: { type: Boolean, default: false },
      emailWeeklyDigest: { type: Boolean, default: true },
      pushBugAssigned: { type: Boolean, default: true },
      pushStatusChange: { type: Boolean, default: true },
      pushNewComment: { type: Boolean, default: true },
      density: { type: String, default: "comfortable" },
      fontSize: { type: String, default: "default" },
      accentColor: { type: String, default: "#1E5185" },
    },
    lastActive: { type: Date },
  },
  { timestamps: true }
);

userSchema.index({ email: 1 });
userSchema.index({ role: 1, status: 1 });

export const User = mongoose.model<IUser>("User", userSchema);
