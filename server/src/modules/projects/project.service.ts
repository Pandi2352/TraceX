import { Project } from "./project.model";
import { UserProject } from "./userProject.model";
import { ApiError } from "../../utils/ApiError";

interface ListOptions {
  userId: string;
  role: string;
  search?: string;
  status?: string;
  sort?: string;
  order?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export class ProjectService {
  // ── Create ──
  static async createProject(data: { name: string; key: string; description?: string; color?: string; lead?: string; startDate?: string; endDate?: string; tags?: string[] }, userId: string) {
    const exists = await Project.findOne({ key: data.key });
    if (exists) throw ApiError.conflict("Project with this key already exists");

    const project = await Project.create({
      ...data,
      lead: data.lead || userId,
      startDate: data.startDate ? new Date(data.startDate) : null,
      endDate: data.endDate ? new Date(data.endDate) : null,
      createdBy: userId,
    });

    // Auto-assign creator
    await UserProject.create({ user: userId, project: project._id });

    const membersCount = 1;
    const bugsCount = 0;
    return { ...project.toObject(), membersCount, bugsCount };
  }

  // ── List with pagination, search, filter, sort ──
  static async listProjects(opts: ListOptions) {
    const { userId, role, search, status, sort = "updatedAt", order = "desc", page = 1, limit = 50 } = opts;
    const skip = (page - 1) * limit;

    // Build filter
    const filter: any = {};

    // Status filter
    if (status && status !== "all") {
      filter.status = status;
    }

    // Search
    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { key: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
      ];
    }

    // Access control: non-admin only sees assigned projects
    if (role !== "admin") {
      const assigned = await UserProject.find({ user: userId }).select("project");
      const projectIds = assigned.map((a) => a.project.toString());

      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { _id: { $in: projectIds } }];
        delete filter.$or;
      } else {
        filter._id = { $in: projectIds };
      }
    }

    // Sort
    const sortObj: any = {};
    const sortField = ["name", "key", "status", "createdAt", "updatedAt"].includes(sort) ? sort : "updatedAt";
    sortObj[sortField] = order === "asc" ? 1 : -1;

    const [projects, total] = await Promise.all([
      Project.find(filter).sort(sortObj).skip(skip).limit(limit).populate("createdBy", "name").populate("lead", "name email"),
      Project.countDocuments(filter),
    ]);

    // Get member counts and bug counts in parallel
    const enriched = await Promise.all(
      projects.map(async (p) => {
        const [membersCount, bugsCount] = await Promise.all([
          UserProject.countDocuments({ project: p._id }),
          getBugCount(p._id.toString()),
        ]);
        return { ...p.toObject(), membersCount, bugsCount };
      })
    );

    return {
      items: enriched,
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

  // ── Get by ID ──
  static async getProjectById(projectId: string, userId: string, role: string) {
    const project = await Project.findById(projectId).populate("createdBy", "name email").populate("lead", "name email");
    if (!project) throw ApiError.notFound("Project not found");

    if (role !== "admin") {
      const assigned = await UserProject.exists({ user: userId, project: projectId });
      if (!assigned) throw ApiError.forbidden("No access to this project");
    }

    const [membersCount, bugsCount] = await Promise.all([
      UserProject.countDocuments({ project: projectId }),
      getBugCount(projectId),
    ]);

    return { ...project.toObject(), membersCount, bugsCount };
  }

  // ── Update ──
  static async updateProject(projectId: string, data: { name?: string; description?: string; status?: string; color?: string; lead?: string | null; startDate?: string | null; endDate?: string | null; tags?: string[] }, userId: string, role: string) {
    const project = await Project.findById(projectId);
    if (!project) throw ApiError.notFound("Project not found");

    if (role !== "admin" && project.createdBy.toString() !== userId) {
      throw ApiError.forbidden("Only project creators or admins can update projects");
    }

    if (data.name !== undefined) project.name = data.name;
    if (data.description !== undefined) project.description = data.description;
    if (data.status !== undefined) project.status = data.status as any;
    if (data.color !== undefined) project.color = data.color;
    if (data.lead !== undefined) project.lead = data.lead as any;
    if (data.startDate !== undefined) project.startDate = data.startDate ? new Date(data.startDate) : undefined;
    if (data.endDate !== undefined) project.endDate = data.endDate ? new Date(data.endDate) : undefined;
    if (data.tags !== undefined) project.tags = data.tags;

    await project.save();

    const membersCount = await UserProject.countDocuments({ project: projectId });
    const bugsCount = await getBugCount(projectId);
    return { ...project.toObject(), membersCount, bugsCount };
  }

  // ── Delete ──
  static async deleteProject(projectId: string, userId: string, role: string) {
    const project = await Project.findById(projectId);
    if (!project) throw ApiError.notFound("Project not found");

    if (role !== "admin") {
      throw ApiError.forbidden("Only admins can delete projects");
    }

    // Remove all member assignments
    await UserProject.deleteMany({ project: projectId });

    // Remove bugs if Bug model exists
    try {
      const Bug = (await import("../bugs/bug.model")).Bug;
      await Bug.deleteMany({ project: projectId });
    } catch { /* Bug model may not exist */ }

    await Project.findByIdAndDelete(projectId);
    return { deleted: true };
  }

  // ── Members ──
  static async getMembers(projectId: string) {
    const project = await Project.findById(projectId);
    if (!project) throw ApiError.notFound("Project not found");

    const members = await UserProject.find({ project: projectId })
      .populate("user", "name email role position status")
      .sort({ assignedAt: -1 });

    return members.map((m: any) => ({ ...m.user.toObject(), assignedAt: m.assignedAt }));
  }

  static async assignMember(projectId: string, targetUserId: string, reqUserId: string, role: string) {
    const project = await Project.findById(projectId);
    if (!project) throw ApiError.notFound("Project not found");

    if (role !== "admin" && project.createdBy.toString() !== reqUserId) {
      throw ApiError.forbidden("Only project creators or admins can manage members");
    }

    const exists = await UserProject.exists({ user: targetUserId, project: projectId });
    if (exists) throw ApiError.conflict("User is already a member");

    await UserProject.create({ user: targetUserId, project: projectId });
    return { assigned: true };
  }

  static async removeMember(projectId: string, targetUserId: string, reqUserId: string, role: string) {
    const project = await Project.findById(projectId);
    if (!project) throw ApiError.notFound("Project not found");

    if (role !== "admin" && project.createdBy.toString() !== reqUserId) {
      throw ApiError.forbidden("Only project creators or admins can manage members");
    }

    const result = await UserProject.findOneAndDelete({ user: targetUserId, project: projectId });
    if (!result) throw ApiError.notFound("Member not found in project");

    // Unassign bugs for this user in this project
    try {
      const Bug = (await import("../bugs/bug.model")).Bug;
      await Bug.updateMany(
        { project: projectId, assignedTo: targetUserId },
        { $unset: { assignedTo: 1 } }
      );
    } catch { /* Bug model may not exist */ }

    return { removed: true };
  }
}

// Helper to get bug count for a project
async function getBugCount(projectId: string): Promise<number> {
  try {
    const Bug = (await import("../bugs/bug.model")).Bug;
    return await Bug.countDocuments({ projectId: projectId });
  } catch {
    return 0;
  }
}
