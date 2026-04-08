import { User } from "./user.model";
import { UserProject } from "../projects/userProject.model";
import { ApiError } from "../../utils/ApiError";
import { hashPassword } from "../../utils/hash";
import { sendInviteEmail } from "../../utils/email";
import crypto from "crypto";

export class UserService {
  static async inviteUser(data: {
    name: string;
    email: string;
    role: string;
    position: string;
    projectIds?: string[];
    tempPassword?: string;
  }) {
    const exists = await User.findOne({ email: data.email });
    if (exists) {
      throw ApiError.conflict("User with this email already exists");
    }

    // Generate a secure temp password if not provided
    const tempPassword = data.tempPassword || crypto.randomBytes(8).toString("hex") + "A1!";
    const hashedPassword = await hashPassword(tempPassword);

    const user = await User.create({
      name: data.name,
      email: data.email,
      password: hashedPassword,
      role: data.role,
      position: data.position,
      status: "invited",
      mustChangePassword: true,
    });

    if (data.projectIds && data.projectIds.length > 0) {
      const assignments = data.projectIds.map(projectId => ({
        user: user._id,
        project: projectId
      }));
      await UserProject.insertMany(assignments);
    }

    // Send email
    await sendInviteEmail(data.email, data.name, tempPassword, data.role, data.position);

    return {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      position: user.position,
      status: user.status,
      mustChangePassword: user.mustChangePassword,
      projects: data.projectIds || [],
    };
  }

  static async listUsers(opts: { search?: string; role?: string; status?: string; page?: number; limit?: number } = {}) {
    const { search, role, status, page = 1, limit = 10 } = opts;
    const skip = (page - 1) * limit;

    const filter: any = {};

    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
        { position: { $regex: q, $options: "i" } },
      ];
    }

    if (role && role !== "all") filter.role = role;
    if (status && status !== "all") filter.status = status;

    const [users, total] = await Promise.all([
      User.find(filter).select("-password").sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    return {
      items: users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }

  static async deactivateUser(id: string) {
    const user = await User.findById(id);
    if (!user) throw ApiError.notFound("User not found");

    if (user.role === "admin") {
      // Prevent deactivating the last admin
      const adminCount = await User.countDocuments({ role: "admin", status: "active" });
      if (adminCount <= 1 && user.status === "active") {
        throw ApiError.badRequest("Cannot deactivate the last active admin");
      }
    }

    user.status = "inactive";
    await user.save();
    return user;
  }

  static async activateUser(id: string) {
    const user = await User.findById(id);
    if (!user) throw ApiError.notFound("User not found");
    if (user.status === "active") throw ApiError.badRequest("User is already active");

    user.status = "active";
    await user.save();
    return user;
  }
}
