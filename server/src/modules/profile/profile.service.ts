import { User } from "../users/user.model";
import { UserProject } from "../projects/userProject.model";
import { ApiError } from "../../utils/ApiError";

export class ProfileService {
  static async getProfile(userId: string) {
    const user = await User.findById(userId).select("-password");
    if (!user) throw ApiError.notFound("User not found");

    // Get assigned projects with bug counts
    const assignments = await UserProject.find({ user: userId }).populate("project", "name key bugsCount status");
    const projects = assignments
      .filter((a: any) => a.project)
      .map((a: any) => ({
        _id: a.project._id,
        name: a.project.name,
        key: a.project.key,
        bugsCount: a.project.bugsCount || 0,
        status: a.project.status,
        assignedAt: a.assignedAt,
      }));

    // Bug stats — count from Bug model if available
    let stats = { projects: projects.length, bugsAssigned: 0, bugsResolved: 0, bugsReported: 0, completionRate: 0 };
    try {
      const Bug = (await import("../bugs/bug.model")).Bug;
      const [assigned, resolved, reported] = await Promise.all([
        Bug.countDocuments({ assignedTo: userId, status: { $nin: ["complete", "closed"] } }),
        Bug.countDocuments({ assignedTo: userId, status: { $in: ["complete", "closed"] } }),
        Bug.countDocuments({ reportedBy: userId }),
      ]);
      const total = assigned + resolved;
      stats = {
        projects: projects.length,
        bugsAssigned: assigned,
        bugsResolved: resolved,
        bugsReported: reported,
        completionRate: total > 0 ? Math.round((resolved / total) * 100) : 0,
      };
    } catch {
      // Bug model may not exist yet
    }

    return {
      user: user.toObject(),
      projects,
      stats,
    };
  }

  static async getPublicProfile(userId: string) {
    const user = await User.findById(userId).select("name email role position status bio location timezone skills links createdAt lastActive");
    if (!user) throw ApiError.notFound("User not found");

    const assignments = await UserProject.find({ user: userId }).populate("project", "name key bugsCount status");
    const projects = assignments
      .filter((a: any) => a.project)
      .map((a: any) => ({
        _id: a.project._id,
        name: a.project.name,
        key: a.project.key,
        bugsCount: a.project.bugsCount || 0,
        status: a.project.status,
      }));

    let stats = { projects: projects.length, bugsAssigned: 0, bugsResolved: 0, bugsReported: 0, completionRate: 0 };
    try {
      const Bug = (await import("../bugs/bug.model")).Bug;
      const [assigned, resolved, reported] = await Promise.all([
        Bug.countDocuments({ assignedTo: userId, status: { $nin: ["complete", "closed"] } }),
        Bug.countDocuments({ assignedTo: userId, status: { $in: ["complete", "closed"] } }),
        Bug.countDocuments({ reportedBy: userId }),
      ]);
      const total = assigned + resolved;
      stats = {
        projects: projects.length,
        bugsAssigned: assigned,
        bugsResolved: resolved,
        bugsReported: reported,
        completionRate: total > 0 ? Math.round((resolved / total) * 100) : 0,
      };
    } catch { /* Bug model may not exist */ }

    return { user: user.toObject(), projects, stats };
  }

  static async updateProfile(userId: string, data: {
    name?: string;
    bio?: string;
    location?: string;
    timezone?: string;
    skills?: string[];
    links?: { github?: string; linkedin?: string; website?: string };
  }) {
    const user = await User.findById(userId);
    if (!user) throw ApiError.notFound("User not found");

    if (data.name !== undefined) user.name = data.name;
    if (data.bio !== undefined) user.bio = data.bio;
    if (data.location !== undefined) user.location = data.location;
    if (data.timezone !== undefined) user.timezone = data.timezone;
    if (data.skills !== undefined) user.skills = data.skills;
    if (data.links !== undefined) {
      user.links = { ...user.links, ...data.links };
    }
    if ((data as any).preferences !== undefined) {
      user.preferences = { ...user.preferences, ...(data as any).preferences };
    }

    await user.save();
    return user.toObject();
  }
}
