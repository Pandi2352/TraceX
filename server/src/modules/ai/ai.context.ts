import { Bug } from "../bugs/bug.model";
import { Project } from "../projects/project.model";
import { User } from "../users/user.model";
import { UserProject } from "../projects/userProject.model";

/**
 * Builds a context string from real database for Gemini to reason over.
 * Keeps it compact to fit within token limits.
 */
export async function buildContext(userId: string, role: string): Promise<string> {
  // Get accessible projects
  let projectFilter: any = {};
  if (role !== "admin") {
    const assigned = await UserProject.find({ user: userId }).select("project").lean();
    projectFilter = { _id: { $in: assigned.map((a) => a.project) } };
  }

  const [projects, bugs, users] = await Promise.all([
    Project.find(projectFilter).select("name key status").lean(),
    Bug.find(role === "admin" ? {} : { projectId: { $in: (await UserProject.find({ user: userId }).select("project").lean()).map((a) => a.project) } })
      .select("bugKey title status priority source assignee projectId createdAt")
      .populate("assignee", "name")
      .populate("projectId", "name key")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    User.find({ status: { $in: ["active", "invited"] } }).select("name role position").lean(),
  ]);

  // Status summary
  const statusCounts: Record<string, number> = {};
  const priorityCounts: Record<string, number> = {};
  const sourceCounts: Record<string, number> = {};
  const projectBugs: Record<string, { open: number; resolved: number; total: number }> = {};
  const assigneeBugs: Record<string, { open: number; resolved: number }> = {};

  bugs.forEach((b: any) => {
    statusCounts[b.status] = (statusCounts[b.status] || 0) + 1;
    priorityCounts[b.priority] = (priorityCounts[b.priority] || 0) + 1;
    sourceCounts[b.source] = (sourceCounts[b.source] || 0) + 1;

    const pName = b.projectId?.name || "Unknown";
    if (!projectBugs[pName]) projectBugs[pName] = { open: 0, resolved: 0, total: 0 };
    projectBugs[pName].total++;
    if (["todo", "in_progress", "in_review"].includes(b.status)) projectBugs[pName].open++;
    else projectBugs[pName].resolved++;

    const aName = b.assignee?.name || "Unassigned";
    if (!assigneeBugs[aName]) assigneeBugs[aName] = { open: 0, resolved: 0 };
    if (["todo", "in_progress", "in_review"].includes(b.status)) assigneeBugs[aName].open++;
    else assigneeBugs[aName].resolved++;
  });

  // Build compact context
  let ctx = `TraceX Bug Tracker Database Context (${new Date().toISOString().split("T")[0]})\n\n`;

  ctx += `PROJECTS (${projects.length}):\n`;
  projects.forEach((p: any) => { ctx += `- ${p.name} [${p.key}] (${p.status})\n`; });

  ctx += `\nTEAM MEMBERS (${users.length}):\n`;
  users.forEach((u: any) => { ctx += `- ${u.name} (${u.role}/${u.position})\n`; });

  ctx += `\nBUG SUMMARY (${bugs.length} total):\n`;
  ctx += `Status: ${Object.entries(statusCounts).map(([k, v]) => `${k}=${v}`).join(", ")}\n`;
  ctx += `Priority: ${Object.entries(priorityCounts).map(([k, v]) => `${k}=${v}`).join(", ")}\n`;
  ctx += `Source: ${Object.entries(sourceCounts).map(([k, v]) => `${k}=${v}`).join(", ")}\n`;

  ctx += `\nBUGS BY PROJECT:\n`;
  Object.entries(projectBugs).forEach(([name, counts]) => {
    ctx += `- ${name}: ${counts.open} open, ${counts.resolved} resolved, ${counts.total} total\n`;
  });

  ctx += `\nTEAM WORKLOAD:\n`;
  Object.entries(assigneeBugs).sort((a, b) => (b[1].open + b[1].resolved) - (a[1].open + a[1].resolved)).forEach(([name, counts]) => {
    ctx += `- ${name}: ${counts.open} open, ${counts.resolved} resolved\n`;
  });

  ctx += `\nRECENT BUGS (last 20):\n`;
  bugs.slice(0, 20).forEach((b: any) => {
    ctx += `- ${b.bugKey}: "${b.title}" [${b.priority}/${b.status}/${b.source}] assigned:${b.assignee?.name || "none"} project:${(b.projectId as any)?.name || "?"} created:${b.createdAt?.toISOString().split("T")[0]}\n`;
  });

  return ctx;
}
