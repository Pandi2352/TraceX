/**
 * Seed 30 bugs across 2 projects (TraceX Core + Mobile App)
 * Run: npx ts-node scripts/seed-bugs.ts
 * Requires: Admin + members + projects already seeded, MongoDB running
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

import { Bug } from "../src/modules/bugs/bug.model";
import { Project } from "../src/modules/projects/project.model";
import { User } from "../src/modules/users/user.model";
import { UserProject } from "../src/modules/projects/userProject.model";

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/tracex";

const bugData = [
  // ── TraceX Core (15 bugs) ──
  { projectKey: "TRC", title: "Session token not refreshing after idle timeout", description: "Users get logged out after 15 min even when actively using the app. The refresh token endpoint returns 401 intermittently.", priority: "P0", status: "in_progress", source: "backend", tags: ["auth", "session"], reproductionSteps: "1. Login\n2. Wait 15 minutes while active\n3. Try any API call\n4. Get 401 error" },
  { projectKey: "TRC", title: "Dashboard stat cards show NaN for empty projects", description: "When a project has zero bugs, the percentage calculation results in NaN/Infinity. Division by zero not handled.", priority: "P1", status: "in_review", source: "frontend", tags: ["dashboard", "ui"], reproductionSteps: "1. Create a new project\n2. Go to dashboard\n3. See NaN in stat cards" },
  { projectKey: "TRC", title: "Bug status resets when editing description", description: "Changing the description field via PATCH endpoint resets the status back to todo. The update handler overwrites all fields.", priority: "P0", status: "todo", source: "api", tags: ["critical", "data-loss"], reproductionSteps: "1. Create bug with status in_progress\n2. Update only description\n3. Status reverts to todo" },
  { projectKey: "TRC", title: "Rate limiter returns 500 instead of 429", description: "When rate limit is exceeded, the gateway returns Internal Server Error instead of Too Many Requests. Wrong error mapping in middleware.", priority: "P0", status: "in_progress", source: "backend", tags: ["gateway", "error-handling"] },
  { projectKey: "TRC", title: "CORS headers missing on error responses", description: "Frontend gets CORS error when API returns 4xx/5xx. The CORS middleware runs after the error handler.", priority: "P1", status: "complete", source: "backend", tags: ["cors", "middleware"], reproductionSteps: "1. Trigger any 400/500 error\n2. Check browser console\n3. See CORS block" },
  { projectKey: "TRC", title: "Activity feed duplicates on page refresh", description: "Same events appear twice in the activity feed after browser refresh. The WebSocket reconnection re-sends history.", priority: "P1", status: "in_review", source: "frontend", tags: ["websocket", "ui"] },
  { projectKey: "TRC", title: "Email notifications sent twice on status change", description: "Duplicate emails triggered when bug status changes. The event listener is registered twice due to hot module reload.", priority: "P1", status: "closed", source: "backend", tags: ["email", "notifications"] },
  { projectKey: "TRC", title: "Search returns stale results after bug update", description: "After updating a bug title, searching for the new title returns no results until page reload. Client cache not invalidated.", priority: "P2", status: "todo", source: "frontend", tags: ["search", "cache"] },
  { projectKey: "TRC", title: "Pagination breaks when filtering by assignee", description: "Applying assignee filter shows wrong total count. The count query doesn't include the assignee filter.", priority: "P2", status: "in_progress", source: "api", tags: ["pagination", "filter"] },
  { projectKey: "TRC", title: "Project creation fails silently with duplicate key", description: "When creating a project with an existing key, the error is caught but the UI shows success. No error toast displayed.", priority: "P2", status: "todo", source: "frontend", tags: ["validation", "ux"] },
  { projectKey: "TRC", title: "Member removal doesn't unassign their bugs", description: "When a member is removed from a project, their assigned bugs remain assigned to them even though they can't access the project.", priority: "P1", status: "in_progress", source: "backend", tags: ["members", "cleanup"] },
  { projectKey: "TRC", title: "Login rate limiter too aggressive on shared IPs", description: "Office users behind NAT get rate limited after 3 failed attempts by any colleague. Per-IP limiting doesn't work for shared networks.", priority: "P2", status: "todo", source: "devops", tags: ["security", "rate-limit"] },
  { projectKey: "TRC", title: "Profile update resets avatar to default", description: "Updating any profile field like bio or location clears the avatar URL. The PATCH endpoint replaces instead of merging.", priority: "P2", status: "complete", source: "api", tags: ["profile", "data-loss"] },
  { projectKey: "TRC", title: "Date picker shows wrong timezone for IST users", description: "Bug creation date shows UTC instead of local timezone. All dates displayed without timezone conversion.", priority: "P3", status: "todo", source: "frontend", tags: ["timezone", "ui"] },
  { projectKey: "TRC", title: "Swagger docs missing for /api/bugs endpoints", description: "API documentation doesn't include any of the bug CRUD endpoints. Swagger config not updated after bug module was added.", priority: "P3", status: "todo", source: "other", tags: ["docs", "api"] },

  // ── Mobile App (15 bugs) ──
  { projectKey: "MOB", title: "Deep link opens wrong screen on cold start", description: "Push notification deep link lands on home screen instead of bug detail when app is not running. Navigation not ready before link processing.", priority: "P0", status: "in_progress", source: "frontend", tags: ["deeplink", "navigation"], reproductionSteps: "1. Kill the app\n2. Receive push notification\n3. Tap notification\n4. Lands on home screen" },
  { projectKey: "MOB", title: "Gallery picker crashes on large photo albums", description: "OOM crash when user has 10k+ photos in gallery. The picker loads all thumbnails at once instead of paginating.", priority: "P0", status: "todo", source: "frontend", tags: ["crash", "memory"], reproductionSteps: "1. Have 10k+ photos\n2. Open gallery picker\n3. App crashes" },
  { projectKey: "MOB", title: "Silent push not waking app on Android 14", description: "Data-only push messages don't trigger the background handler on Android 14. New battery optimization restrictions block background execution.", priority: "P0", status: "todo", source: "devops", tags: ["android", "push"] },
  { projectKey: "MOB", title: "Notification badge count not clearing on iOS", description: "Badge number stays after reading all notifications. setBadgeCount(0) not called when app comes to foreground.", priority: "P1", status: "in_progress", source: "frontend", tags: ["ios", "notifications"] },
  { projectKey: "MOB", title: "Back button closes app from nested screens", description: "Android hardware back button exits the app instead of going to previous screen when navigating deep into stack.", priority: "P1", status: "todo", source: "frontend", tags: ["android", "navigation"] },
  { projectKey: "MOB", title: "Image compression strips EXIF orientation", description: "Photos appear rotated 90 degrees after upload on some Samsung devices. EXIF data lost during compression step.", priority: "P1", status: "in_progress", source: "frontend", tags: ["camera", "android"] },
  { projectKey: "MOB", title: "Queued mutations lost on app force kill", description: "Offline changes disappear when user force-closes the app. Mutation queue stored in memory, not persisted to AsyncStorage.", priority: "P0", status: "in_progress", source: "backend", tags: ["offline", "data-loss"] },
  { projectKey: "MOB", title: "Conflict resolution picks wrong version on sync", description: "Server version overwrites newer local changes during sync. No timestamp comparison, last-write-wins strategy is wrong.", priority: "P1", status: "todo", source: "backend", tags: ["sync", "conflict"] },
  { projectKey: "MOB", title: "Tab bar flickers on fast tab switching", description: "Rapid switching between tabs causes a brief white flash. Lazy-loaded screens unmount and remount too aggressively.", priority: "P2", status: "in_review", source: "frontend", tags: ["ui", "performance"] },
  { projectKey: "MOB", title: "Sync spinner stuck when sync fails silently", description: "Loading indicator never disappears when background sync fails. No timeout or error state fallback implemented.", priority: "P2", status: "in_review", source: "frontend", tags: ["sync", "ui"] },
  { projectKey: "MOB", title: "Token refresh not synced to backend after rotation", description: "FCM token gets rotated by OS but the new token isn't sent to server. Causes push delivery failures for 5-10% of users.", priority: "P1", status: "complete", source: "backend", tags: ["push", "fcm"] },
  { projectKey: "MOB", title: "Theme toggle requires app restart to take effect", description: "Switching between light and dark mode doesn't update the UI until the app is restarted. Theme context not reactive.", priority: "P2", status: "complete", source: "frontend", tags: ["theme", "ui"] },
  { projectKey: "MOB", title: "Cache clear doesn't remove downloaded attachments", description: "The clear cache option only clears API response cache but leaves downloaded file attachments taking up storage.", priority: "P2", status: "todo", source: "frontend", tags: ["storage", "cache"] },
  { projectKey: "MOB", title: "Screen transitions jank on low-end Android devices", description: "Navigation animation drops to 15fps on budget phones. Native driver not enabled for screen transition animations.", priority: "P1", status: "closed", source: "frontend", tags: ["performance", "android"] },
  { projectKey: "MOB", title: "App size increased 40MB after last release", description: "Bundle size jumped from 25MB to 65MB. Unoptimized images and unused native modules included in the build.", priority: "P2", status: "todo", source: "devops", tags: ["build", "optimization"] },
];

function randomDate(daysAgo: number) {
  return new Date(Date.now() - Math.random() * daysAgo * 24 * 60 * 60 * 1000);
}

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB");

  // Get projects
  const trc = await Project.findOne({ key: "TRC" });
  const mob = await Project.findOne({ key: "MOB" });

  if (!trc || !mob) {
    console.error("Projects TRC and MOB not found. Run seed:projects first.");
    process.exit(1);
  }

  // Get project members for random assignment
  const trcMembers = await UserProject.find({ project: trc._id }).select("user");
  const mobMembers = await UserProject.find({ project: mob._id }).select("user");

  if (trcMembers.length === 0 || mobMembers.length === 0) {
    console.error("No members assigned to projects. Run seed:projects first.");
    process.exit(1);
  }

  const trcUserIds = trcMembers.map((m) => m.user.toString());
  const mobUserIds = mobMembers.map((m) => m.user.toString());

  let created = 0;
  let skipped = 0;

  for (const b of bugData) {
    const project = b.projectKey === "TRC" ? trc : mob;
    const memberPool = b.projectKey === "TRC" ? trcUserIds : mobUserIds;

    // Check if bug already exists by title
    const exists = await Bug.findOne({ title: b.title, projectId: project._id });
    if (exists) {
      console.log(`  SKIP: ${b.title.slice(0, 50)}... (already exists)`);
      skipped++;
      continue;
    }

    const bugCount = await Bug.countDocuments({ projectId: project._id });
    const bugKey = `${project.key}-${bugCount + 1}`;

    const reporter = memberPool[Math.floor(Math.random() * memberPool.length)];
    const assignee = Math.random() > 0.15 ? memberPool[Math.floor(Math.random() * memberPool.length)] : undefined;

    const createdAt = randomDate(60);
    const updatedAt = new Date(createdAt.getTime() + Math.random() * 15 * 24 * 60 * 60 * 1000);

    await Bug.create({
      projectId: project._id,
      bugKey,
      title: b.title,
      description: b.description,
      priority: b.priority,
      status: b.status,
      source: b.source,
      tags: b.tags,
      reproductionSteps: b.reproductionSteps || "",
      reporter,
      assignee,
      createdAt,
      updatedAt,
    });

    console.log(`  ✓ ${bugKey}: ${b.title.slice(0, 50)}... [${b.priority}/${b.status}]`);
    created++;
  }

  console.log(`\nDone! Created: ${created}, Skipped: ${skipped}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
