import { Bug } from "./bug.model";
import { BugActivity } from "./bugActivity.model";
import { Project } from "../projects/project.model";
import { UserProject } from "../projects/userProject.model";
import { User } from "../users/user.model";
import { NotificationService } from "../notifications/notification.service";
import { ApiError } from "../../utils/ApiError";

interface ListOptions {
  search?: string;
  status?: string;
  priority?: string;
  source?: string;
  assignee?: string;
  projectId?: string;
  page?: number;
  limit?: number;
}

async function checkProjectAccess(projectId: string, userId: string, role: string) {
  const project = await Project.findById(projectId);
  if (!project) throw ApiError.notFound("Project not found");
  if (role !== "admin") {
    const hasAccess = await UserProject.exists({ user: userId, project: project._id });
    if (!hasAccess) throw ApiError.forbidden("No access to this project");
  }
  return project;
}

function buildFilter(base: any, query: ListOptions) {
  const filter: any = { ...base };
  if (query.status && query.status !== "all") filter.status = query.status;
  if (query.priority && query.priority !== "all") filter.priority = query.priority;
  if (query.source && query.source !== "all") filter.source = query.source;
  if (query.assignee) filter.assignee = query.assignee;
  if (query.search && query.search.trim()) {
    const q = query.search.trim();
    const searchOr = [
      { title: { $regex: q, $options: "i" } },
      { bugKey: { $regex: q, $options: "i" } },
      { description: { $regex: q, $options: "i" } },
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
      delete filter.$or;
    } else {
      filter.$or = searchOr;
    }
  }
  return filter;
}

export class BugService {
  static async createBug(data: any, reporterId: string, role: string) {
    const project = await checkProjectAccess(data.projectId, reporterId, role);
    const bugCount = await Bug.countDocuments({ projectId: project._id });
    const bugKey = `${project.key}-${bugCount + 1}`;

    const bug = await Bug.create({
      ...data,
      bugKey,
      reporter: reporterId,
    });

    // Log creation activity
    await BugActivity.create({ bugId: bug._id, action: "created", field: "bug", newValue: bug.title, actor: reporterId });

    if (data.assignee) {
      const assigneeName = await User.findById(data.assignee).select("name");
      await BugActivity.create({ bugId: bug._id, action: "assigned", field: "assignee", newValue: assigneeName?.name || data.assignee, actor: reporterId });
    }

    return bug;
  }

  static async getBugsByProject(projectId: string, query: ListOptions, userId: string, role: string) {
    await checkProjectAccess(projectId, userId, role);

    const { page = 1, limit = 10 } = query;
    const skip = (page - 1) * limit;
    const filter = buildFilter({ projectId }, query);

    const [bugs, total] = await Promise.all([
      Bug.find(filter)
        .populate("assignee", "name email")
        .populate("reporter", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Bug.countDocuments(filter),
    ]);

    return {
      items: bugs,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit), hasNext: page * limit < total, hasPrev: page > 1 },
    };
  }

  static async getGlobalBugs(query: ListOptions, userId: string, role: string) {
    const { page = 1, limit = 10 } = query;
    const skip = (page - 1) * limit;
    const base: any = {};

    // Filter by specific project if provided
    if (query.projectId && query.projectId !== "all") {
      base.projectId = query.projectId;
    } else if (role !== "admin") {
      const assigned = await UserProject.find({ user: userId }).select("project");
      base.projectId = { $in: assigned.map((a) => a.project.toString()) };
    }

    const filter = buildFilter(base, query);

    const [bugs, total] = await Promise.all([
      Bug.find(filter)
        .populate("assignee", "name email")
        .populate("reporter", "name email")
        .populate({ path: "projectId", select: "name key color" })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Bug.countDocuments(filter),
    ]);

    return {
      items: bugs,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit), hasNext: page * limit < total, hasPrev: page > 1 },
    };
  }

  static async getBugById(id: string, userId: string, role: string) {
    const bug = await Bug.findById(id)
      .populate("assignee", "name email")
      .populate("reporter", "name email")
      .populate("remarks.author", "name email")
      .populate({ path: "projectId", select: "name key color" });
    if (!bug) throw ApiError.notFound("Bug not found");

    if (role !== "admin") {
      const hasAccess = await UserProject.exists({ user: userId, project: bug.projectId });
      if (!hasAccess) throw ApiError.forbidden("No access to this bug");
    }
    return bug;
  }

  static async updateBug(id: string, data: any, userId: string, role: string) {
    const bug = await Bug.findById(id);
    if (!bug) throw ApiError.notFound("Bug not found");

    if (role !== "admin") {
      const hasAccess = await UserProject.exists({ user: userId, project: bug.projectId });
      if (!hasAccess) throw ApiError.forbidden("No access to update this bug");
    }

    // Track changes for activity log
    const trackedFields = ["status", "priority", "source", "title", "assignee"];
    const activities: any[] = [];

    for (const field of trackedFields) {
      if (data[field] !== undefined && String(data[field]) !== String((bug as any)[field] || "")) {
        let oldVal = String((bug as any)[field] || "unset");
        let newVal = String(data[field] || "unset");

        if (field === "assignee") {
          if (bug.assignee) {
            const oldUser = await User.findById(bug.assignee).select("name");
            oldVal = oldUser?.name || oldVal;
          } else {
            oldVal = "Unassigned";
          }
          if (data[field] && data[field] !== "null") {
            const newUser = await User.findById(data[field]).select("name");
            newVal = newUser?.name || newVal;
          } else {
            newVal = "Unassigned";
          }
        }

        activities.push({
          bugId: bug._id,
          action: field === "assignee" ? "assigned" : "changed",
          field,
          oldValue: oldVal,
          newValue: newVal,
          actor: userId,
        });
      }
    }

    // Handle unassign
    if (data.assignee === null || data.assignee === "") {
      if (bug.assignee) {
        const oldUser = await User.findById(bug.assignee).select("name");
        activities.push({
          bugId: bug._id,
          action: "unassigned",
          field: "assignee",
          oldValue: oldUser?.name || "Unknown",
          newValue: "Unassigned",
          actor: userId,
        });
      }
      await Bug.findByIdAndUpdate(id, { $unset: { assignee: 1 } });
      delete data.assignee;
    }

    const updated = await Bug.findByIdAndUpdate(id, data, { new: true })
      .populate("assignee", "name email")
      .populate("reporter", "name email");

    // Save activities
    if (activities.length > 0) {
      await BugActivity.insertMany(activities);
    }

    // Notify assignee on status change
    const statusChange = activities.find((a) => a.field === "status");
    if (statusChange && bug.assignee && bug.assignee.toString() !== userId) {
      const project = await Project.findById(bug.projectId).select("name");
      NotificationService.create({
        recipient: bug.assignee.toString(),
        type: "status_change",
        title: `Status changed to ${statusChange.newValue}`,
        message: `${bug.bugKey}: ${bug.title}`,
        data: { bugId: bug._id.toString(), bugKey: bug.bugKey, projectId: bug.projectId.toString(), projectName: project?.name },
        actor: userId,
      }).catch(() => {});
    }

    return updated;
  }

  static async deleteBug(id: string, userId: string, role: string) {
    const bug = await Bug.findById(id);
    if (!bug) throw ApiError.notFound("Bug not found");
    if (role !== "admin") throw ApiError.forbidden("Only admins can delete bugs");
    await BugActivity.deleteMany({ bugId: id });
    await Bug.findByIdAndDelete(id);
    return { deleted: true };
  }

  static async addRemark(bugId: string, text: string, userId: string, role: string) {
    const bug = await Bug.findById(bugId);
    if (!bug) throw ApiError.notFound("Bug not found");

    if (role !== "admin") {
      const hasAccess = await UserProject.exists({ user: userId, project: bug.projectId });
      if (!hasAccess) throw ApiError.forbidden("No access to this bug");
    }

    bug.remarks.push({ text, author: userId as any, createdAt: new Date() });
    await bug.save();

    const actor = await User.findById(userId).select("name");
    await BugActivity.create({
      bugId: bug._id,
      action: "remark",
      field: "remark",
      newValue: text.length > 100 ? text.slice(0, 100) + "..." : text,
      actor: userId,
    });

    // Notify assignee and reporter about the remark
    const project = await Project.findById(bug.projectId).select("name");
    const recipients = new Set<string>();
    if (bug.assignee && bug.assignee.toString() !== userId) recipients.add(bug.assignee.toString());
    if (bug.reporter.toString() !== userId) recipients.add(bug.reporter.toString());

    for (const recipientId of recipients) {
      NotificationService.create({
        recipient: recipientId,
        type: "remark",
        title: "New remark on bug",
        message: `${bug.bugKey}: ${text.length > 80 ? text.slice(0, 80) + "..." : text}`,
        data: { bugId: bug._id.toString(), bugKey: bug.bugKey, projectId: bug.projectId.toString(), projectName: project?.name },
        actor: userId,
      }).catch(() => {});
    }

    const updated = await Bug.findById(bugId)
      .populate("assignee", "name email")
      .populate("reporter", "name email")
      .populate("remarks.author", "name email");

    return updated;
  }

  static async changeAssignee(bugId: string, assigneeId: string | null, userId: string, role: string) {
    const bug = await Bug.findById(bugId);
    if (!bug) throw ApiError.notFound("Bug not found");

    if (role !== "admin") {
      const hasAccess = await UserProject.exists({ user: userId, project: bug.projectId });
      if (!hasAccess) throw ApiError.forbidden("No access to this bug");
    }

    const oldAssigneeName = bug.assignee
      ? (await User.findById(bug.assignee).select("name"))?.name || "Unknown"
      : "Unassigned";

    let newAssigneeName = "Unassigned";

    if (assigneeId) {
      const newUser = await User.findById(assigneeId).select("name");
      newAssigneeName = newUser?.name || "Unknown";
      bug.assignee = assigneeId as any;
    } else {
      bug.assignee = undefined;
    }

    await bug.save();

    await BugActivity.create({
      bugId: bug._id,
      action: assigneeId ? "assigned" : "unassigned",
      field: "assignee",
      oldValue: oldAssigneeName,
      newValue: newAssigneeName,
      actor: userId,
    });

    // Notify new assignee
    if (assigneeId && assigneeId !== userId) {
      const actorName = (await User.findById(userId).select("name"))?.name || "Someone";
      const project = await Project.findById(bug.projectId).select("name");
      NotificationService.create({
        recipient: assigneeId,
        type: "bug_assigned",
        title: "Bug assigned to you",
        message: `${bug.bugKey}: ${bug.title}`,
        data: { bugId: bug._id.toString(), bugKey: bug.bugKey, projectId: bug.projectId.toString(), projectName: project?.name },
        actor: userId,
      }).catch(() => {});
    }

    const updated = await Bug.findById(bugId)
      .populate("assignee", "name email")
      .populate("reporter", "name email")
      .populate("remarks.author", "name email");

    return updated;
  }

  static async getActivities(bugId: string, userId: string, role: string) {
    const bug = await Bug.findById(bugId);
    if (!bug) throw ApiError.notFound("Bug not found");

    if (role !== "admin") {
      const hasAccess = await UserProject.exists({ user: userId, project: bug.projectId });
      if (!hasAccess) throw ApiError.forbidden("No access to this bug");
    }

    const activities = await BugActivity.find({ bugId })
      .populate("actor", "name email")
      .sort({ createdAt: -1 });

    return activities;
  }
}
