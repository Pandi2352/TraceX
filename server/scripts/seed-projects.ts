/**
 * Seed 20 projects and assign random members
 * Run: npx ts-node scripts/seed-projects.ts
 * Requires: Admin user + members already seeded, MongoDB running
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

import { Project } from "../src/modules/projects/project.model";
import { User } from "../src/modules/users/user.model";
import { UserProject } from "../src/modules/projects/userProject.model";

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/tracex";

const COLORS = ["#1E5185", "#2A9D8F", "#E07850", "#D88B07", "#1B9C4F", "#8B5CF6", "#EC4899", "#64748B"];

const projects = [
  { name: "TraceX Core", key: "TRC", description: "Main bug tracking platform — core API and frontend", status: "active", tags: ["core", "platform"] },
  { name: "Payment Gateway", key: "PAY", description: "Stripe and Razorpay integration service", status: "active", tags: ["payments", "integration"] },
  { name: "Mobile App", key: "MOB", description: "React Native cross-platform mobile client", status: "active", tags: ["mobile", "react-native"] },
  { name: "Auth Service", key: "AUTH", description: "OAuth2, SSO, and session management microservice", status: "active", tags: ["security", "auth"] },
  { name: "Analytics Dashboard", key: "ANL", description: "Internal metrics, charts, and reporting UI", status: "active", tags: ["analytics", "dashboard"] },
  { name: "Legacy CRM", key: "CRM", description: "Deprecated customer management system — migration pending", status: "archived", tags: ["legacy", "crm"] },
  { name: "Notification Engine", key: "NTF", description: "Email, push, and in-app notification delivery system", status: "active", tags: ["notifications", "email"] },
  { name: "File Storage Service", key: "FSS", description: "S3-compatible file upload, storage, and CDN delivery", status: "active", tags: ["storage", "cdn"] },
  { name: "API Gateway", key: "GW", description: "Rate limiting, request routing, and API versioning layer", status: "active", tags: ["api", "gateway"] },
  { name: "Search Service", key: "SRC", description: "Elasticsearch-based full-text search across all entities", status: "active", tags: ["search", "elasticsearch"] },
  { name: "User Portal", key: "USR", description: "Self-service portal for end users — profile, billing, support", status: "active", tags: ["portal", "self-service"] },
  { name: "Admin Panel", key: "ADM", description: "Internal admin dashboard for ops and support team", status: "active", tags: ["admin", "internal"] },
  { name: "CI/CD Pipeline", key: "CICD", description: "Build, test, and deployment automation infrastructure", status: "active", tags: ["devops", "ci-cd"] },
  { name: "Data Pipeline", key: "DPL", description: "ETL jobs, data warehouse sync, and batch processing", status: "on_hold", tags: ["data", "etl"] },
  { name: "Webhook Service", key: "WHK", description: "Outbound webhook delivery with retry and logging", status: "active", tags: ["webhooks", "integration"] },
  { name: "Chat System", key: "CHT", description: "Real-time messaging between team members and support", status: "active", tags: ["chat", "realtime"] },
  { name: "Billing Module", key: "BIL", description: "Subscription management, invoicing, and tax calculation", status: "active", tags: ["billing", "finance"] },
  { name: "Monitoring Stack", key: "MON", description: "Grafana, Prometheus, and alerting infrastructure", status: "active", tags: ["monitoring", "observability"] },
  { name: "Design System", key: "DSN", description: "Shared UI component library and design tokens", status: "active", tags: ["design", "components"] },
  { name: "Documentation Site", key: "DOC", description: "Public API docs, guides, and changelog powered by MDX", status: "on_hold", tags: ["docs", "mdx"] },
];

function randomColor() {
  return COLORS[Math.floor(Math.random() * COLORS.length)];
}

function randomDate(startDays: number, endDays: number) {
  const now = Date.now();
  const start = now - startDays * 24 * 60 * 60 * 1000;
  const end = now - endDays * 24 * 60 * 60 * 1000;
  return new Date(start + Math.random() * (end - start));
}

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB");

  // Get admin user (creator)
  const admin = await User.findOne({ role: "admin" });
  if (!admin) {
    console.error("No admin user found. Run seed-admin first.");
    process.exit(1);
  }

  // Get all users for random assignment
  const allUsers = await User.find({ status: { $in: ["active", "invited"] } });
  if (allUsers.length === 0) {
    console.error("No users found. Run seed-members first.");
    process.exit(1);
  }

  let created = 0;
  let skipped = 0;

  for (const p of projects) {
    const exists = await Project.findOne({ key: p.key });
    if (exists) {
      console.log(`  SKIP: ${p.key} — ${p.name} (already exists)`);
      skipped++;
      continue;
    }

    // Pick a random lead from users
    const lead = allUsers[Math.floor(Math.random() * allUsers.length)];

    const project = await Project.create({
      name: p.name,
      key: p.key,
      description: p.description,
      status: p.status,
      color: randomColor(),
      lead: lead._id,
      startDate: randomDate(180, 30),
      endDate: p.status === "archived" ? randomDate(30, 0) : null,
      tags: p.tags,
      createdBy: admin._id,
    });

    // Assign admin + lead + 3-8 random members
    const memberCount = 3 + Math.floor(Math.random() * 6);
    const shuffled = [...allUsers].sort(() => Math.random() - 0.5);
    const toAssign = new Set<string>([admin._id.toString(), lead._id.toString()]);

    for (const u of shuffled) {
      if (toAssign.size >= memberCount + 2) break;
      toAssign.add(u._id.toString());
    }

    for (const userId of toAssign) {
      const alreadyAssigned = await UserProject.exists({ user: userId, project: project._id });
      if (!alreadyAssigned) {
        await UserProject.create({ user: userId, project: project._id });
      }
    }

    console.log(`  ✓ Created: ${p.key} — ${p.name} (${toAssign.size} members, lead: ${lead.name})`);
    created++;
  }

  console.log(`\nDone! Created: ${created}, Skipped: ${skipped}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
