import mongoose from "mongoose";
import { Bug } from "../bugs/bug.model";
import { Project } from "../projects/project.model";
import { User } from "../users/user.model";
import { UserProject } from "../projects/userProject.model";

// Simple in-memory cache (TTL 30 seconds)
const cache = new Map<string, { data: any; expires: number }>();
const CACHE_TTL = 30 * 1000;

function getCached(key: string) {
  const entry = cache.get(key);
  if (entry && entry.expires > Date.now()) return entry.data;
  cache.delete(key);
  return null;
}

function setCache(key: string, data: any) {
  cache.set(key, { data, expires: Date.now() + CACHE_TTL });
}

export class DashboardService {
  static async getStats(userId: string, role: string) {
    const cacheKey = `dashboard:${userId}:${role}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    // Build project filter for non-admin
    let projectFilter: any = {};
    if (role !== "admin") {
      const assigned = await UserProject.find({ user: userId }).select("project").lean();
      const ids = assigned.map((a) => a.project);
      projectFilter = { projectId: { $in: ids } };
    }

    const eightWeeksAgo = new Date(Date.now() - 56 * 24 * 60 * 60 * 1000);
    const userObjId = new mongoose.Types.ObjectId(userId);

    // Run ALL aggregations in parallel
    const [
      basicCounts,
      statusAndPriority,
      bugsByProject,
      bugsBySource,
      teamWorkload,
      weeklyOpened,
      weeklyResolved,
      myBugs,
    ] = await Promise.all([
      // 1. Basic counts
      Promise.all([
        Bug.countDocuments(projectFilter),
        role === "admin" ? Project.countDocuments({ status: "active" }) : UserProject.countDocuments({ user: userId }),
        User.countDocuments({ status: { $in: ["active", "invited"] } }),
      ]),

      // 2. Status + Priority in ONE aggregation (avoid 2 separate scans)
      Bug.aggregate([
        { $match: projectFilter },
        { $facet: {
          status: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
          priority: [{ $group: { _id: "$priority", count: { $sum: 1 } } }],
        }},
      ]),

      // 3. Bugs by project (top 8)
      Bug.aggregate([
        { $match: projectFilter },
        { $group: {
          _id: "$projectId",
          open: { $sum: { $cond: [{ $in: ["$status", ["todo", "in_progress", "in_review"]] }, 1, 0] } },
          resolved: { $sum: { $cond: [{ $in: ["$status", ["complete", "closed"]] }, 1, 0] } },
          total: { $sum: 1 },
        }},
        { $sort: { total: -1 } },
        { $limit: 8 },
        { $lookup: { from: "projects", localField: "_id", foreignField: "_id", as: "project" } },
        { $unwind: "$project" },
        { $project: { name: "$project.name", key: "$project.key", color: "$project.color", open: 1, resolved: 1, total: 1 } },
      ]),

      // 4. Bugs by source
      Bug.aggregate([
        { $match: projectFilter },
        { $group: { _id: "$source", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // 5. Team workload (top 8)
      Bug.aggregate([
        { $match: { ...projectFilter, assignee: { $exists: true, $ne: null } } },
        { $group: {
          _id: "$assignee",
          open: { $sum: { $cond: [{ $in: ["$status", ["todo", "in_progress", "in_review"]] }, 1, 0] } },
          resolved: { $sum: { $cond: [{ $in: ["$status", ["complete", "closed"]] }, 1, 0] } },
          total: { $sum: 1 },
        }},
        { $sort: { total: -1 } },
        { $limit: 8 },
        { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
        { $unwind: "$user" },
        { $project: { name: "$user.name", open: 1, resolved: 1, total: 1 } },
      ]),

      // 6. Weekly opened
      Bug.aggregate([
        { $match: { ...projectFilter, createdAt: { $gte: eightWeeksAgo } } },
        { $group: { _id: { $dateToString: { format: "%Y-W%V", date: "$createdAt" } }, opened: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),

      // 7. Weekly resolved
      Bug.aggregate([
        { $match: { ...projectFilter, status: { $in: ["complete", "closed"] }, updatedAt: { $gte: eightWeeksAgo } } },
        { $group: { _id: { $dateToString: { format: "%Y-W%V", date: "$updatedAt" } }, closed: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),

      // 8. My bugs
      Promise.all([
        Bug.countDocuments({ assignee: userObjId, status: { $in: ["todo", "in_progress", "in_review"] } }),
        Bug.countDocuments({ assignee: userObjId, status: { $in: ["complete", "closed"] } }),
      ]),
    ]);

    // Parse results
    const [totalBugs, totalProjects, totalMembers] = basicCounts;
    const [myOpen, myResolved] = myBugs;

    const sm: Record<string, number> = {};
    (statusAndPriority[0]?.status || []).forEach((s: any) => { sm[s._id] = s.count; });
    const priorityCounts = statusAndPriority[0]?.priority || [];

    // Merge weekly trend
    const weekMap: Record<string, { week: string; opened: number; closed: number }> = {};
    weeklyOpened.forEach((w: any) => { weekMap[w._id] = { week: w._id, opened: w.opened, closed: 0 }; });
    weeklyResolved.forEach((w: any) => {
      if (weekMap[w._id]) weekMap[w._id].closed = w.closed;
      else weekMap[w._id] = { week: w._id, opened: 0, closed: w.closed };
    });
    const trend = Object.values(weekMap).sort((a, b) => a.week.localeCompare(b.week));

    const result = {
      summary: {
        totalBugs,
        todo: sm["todo"] || 0,
        inProgress: sm["in_progress"] || 0,
        inReview: sm["in_review"] || 0,
        complete: sm["complete"] || 0,
        closed: sm["closed"] || 0,
        totalProjects,
        totalMembers,
        myOpen,
        myResolved,
      },
      priority: priorityCounts.map((p: any) => ({ priority: p._id, count: p.count })),
      bugsByProject,
      bugsBySource: bugsBySource.map((s: any) => ({ name: s._id, count: s.count })),
      teamWorkload,
      trend,
    };

    setCache(cacheKey, result);
    return result;
  }
}
