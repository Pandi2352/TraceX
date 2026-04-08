import mongoose from "mongoose";
import { Bug } from "../bugs/bug.model";
import { UserProject } from "./userProject.model";
import { Project } from "./project.model";
import { ApiError } from "../../utils/ApiError";

export class ProjectAnalyticsService {
  static async getAnalytics(projectId: string, userId: string, role: string) {
    const project = await Project.findById(projectId).lean();
    if (!project) throw ApiError.notFound("Project not found");

    if (role !== "admin") {
      const hasAccess = await UserProject.exists({ user: userId, project: projectId });
      if (!hasAccess) throw ApiError.forbidden("No access to this project");
    }

    const pid = new mongoose.Types.ObjectId(projectId);
    const eightWeeksAgo = new Date(Date.now() - 56 * 24 * 60 * 60 * 1000);

    // ALL aggregations in parallel
    const [
      statusAndPriority,
      sourceCounts,
      assigneeCounts,
      tagCounts,
      weeklyCreated,
      membersCount,
    ] = await Promise.all([
      // 1. Status + Priority in one scan using $facet
      Bug.aggregate([
        { $match: { projectId: pid } },
        { $facet: {
          status: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
          priority: [{ $group: { _id: "$priority", count: { $sum: 1 } } }],
        }},
      ]),

      // 2. By source
      Bug.aggregate([
        { $match: { projectId: pid } },
        { $group: { _id: "$source", count: { $sum: 1 } } },
      ]),

      // 3. By assignee
      Bug.aggregate([
        { $match: { projectId: pid, assignee: { $exists: true, $ne: null } } },
        { $group: {
          _id: "$assignee",
          open: { $sum: { $cond: [{ $in: ["$status", ["todo", "in_progress", "in_review"]] }, 1, 0] } },
          resolved: { $sum: { $cond: [{ $in: ["$status", ["complete", "closed"]] }, 1, 0] } },
          total: { $sum: 1 },
        }},
        { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
        { $unwind: "$user" },
        { $project: { name: "$user.name", open: 1, resolved: 1, total: 1 } },
        { $sort: { total: -1 } },
      ]),

      // 4. By tag
      Bug.aggregate([
        { $match: { projectId: pid } },
        { $unwind: "$tags" },
        { $group: { _id: "$tags", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),

      // 5. Weekly trend
      Bug.aggregate([
        { $match: { projectId: pid, createdAt: { $gte: eightWeeksAgo } } },
        { $group: { _id: { $dateToString: { format: "%Y-W%V", date: "$createdAt" } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),

      // 6. Members count
      UserProject.countDocuments({ project: projectId }),
    ]);

    // Parse status + priority from facet result
    const statMap: Record<string, number> = {};
    (statusAndPriority[0]?.status || []).forEach((s: any) => { statMap[s._id] = s.count; });
    const prioMap: Record<string, number> = {};
    (statusAndPriority[0]?.priority || []).forEach((p: any) => { prioMap[p._id] = p.count; });

    const total = Object.values(statMap).reduce((a, b) => a + b, 0);
    const todo = statMap["todo"] || 0;
    const inProgress = statMap["in_progress"] || 0;
    const inReview = statMap["in_review"] || 0;
    const complete = statMap["complete"] || 0;
    const closed = statMap["closed"] || 0;
    const resolved = complete + closed;
    const resolvedRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

    return {
      project: { _id: project._id, name: project.name, key: project.key, color: project.color },
      summary: { total, todo, inProgress, inReview, complete, closed, resolvedRate, membersCount },
      priority: { P0: prioMap["P0"] || 0, P1: prioMap["P1"] || 0, P2: prioMap["P2"] || 0, P3: prioMap["P3"] || 0 },
      bySource: sourceCounts.map((s: any) => ({ name: s._id, count: s.count })),
      byAssignee: assigneeCounts,
      byTag: tagCounts.map((t: any) => ({ tag: t._id, count: t.count })),
      weeklyTrend: weeklyCreated.map((w: any) => ({ week: w._id, count: w.count })),
    };
  }
}
