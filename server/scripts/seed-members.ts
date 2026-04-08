/**
 * Seed 20 team members
 * Run: npx ts-node scripts/seed-members.ts
 * Requires: Admin user already seeded, MongoDB running
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

import { User } from "../src/modules/users/user.model";
import { hashPassword } from "../src/utils/hash";

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/tracex";

const members = [
  { name: "Arjun Kumar", email: "arjun@tracex.dev", role: "developer", position: "backend" },
  { name: "Divya Sharma", email: "divya@tracex.dev", role: "developer", position: "frontend" },
  { name: "Karthik Rajan", email: "karthik@tracex.dev", role: "developer", position: "backend" },
  { name: "Sneha Patel", email: "sneha@tracex.dev", role: "tester", position: "qa" },
  { name: "Ravi Shankar", email: "ravi@tracex.dev", role: "developer", position: "frontend" },
  { name: "Priya Nair", email: "priya@tracex.dev", role: "tester", position: "qa" },
  { name: "Vikram Singh", email: "vikram@tracex.dev", role: "developer", position: "devops" },
  { name: "Ananya Reddy", email: "ananya@tracex.dev", role: "developer", position: "fullstack" },
  { name: "Rohit Menon", email: "rohit@tracex.dev", role: "developer", position: "backend" },
  { name: "Meera Iyer", email: "meera@tracex.dev", role: "developer", position: "frontend" },
  { name: "Aditya Verma", email: "aditya@tracex.dev", role: "developer", position: "fullstack" },
  { name: "Kavitha Das", email: "kavitha@tracex.dev", role: "tester", position: "qa" },
  { name: "Suresh Babu", email: "suresh@tracex.dev", role: "developer", position: "backend" },
  { name: "Lakshmi Rao", email: "lakshmi@tracex.dev", role: "developer", position: "frontend" },
  { name: "Deepak Joshi", email: "deepak@tracex.dev", role: "developer", position: "devops" },
  { name: "Nithya Krishnan", email: "nithya@tracex.dev", role: "tester", position: "qa" },
  { name: "Harish Gupta", email: "harish@tracex.dev", role: "developer", position: "backend" },
  { name: "Pooja Mehta", email: "pooja@tracex.dev", role: "developer", position: "design" },
  { name: "Sanjay Pillai", email: "sanjay@tracex.dev", role: "developer", position: "fullstack" },
  { name: "Revathi Sundaram", email: "revathi@tracex.dev", role: "tester", position: "qa" },
];

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB");

  const tempPassword = await hashPassword("Welcome@2026");
  let created = 0;
  let skipped = 0;

  for (const m of members) {
    const exists = await User.findOne({ email: m.email });
    if (exists) {
      console.log(`  SKIP: ${m.email} (already exists)`);
      skipped++;
      continue;
    }

    await User.create({
      name: m.name,
      email: m.email,
      password: tempPassword,
      role: m.role,
      position: m.position,
      status: "invited",
      mustChangePassword: true,
      bio: "",
      location: "India",
      timezone: "Asia/Kolkata",
    });

    console.log(`  ✓ Created: ${m.name} (${m.email}) — ${m.role}/${m.position}`);
    created++;
  }

  console.log(`\nDone! Created: ${created}, Skipped: ${skipped}`);
  console.log("Temp password for all: Welcome@2026");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
