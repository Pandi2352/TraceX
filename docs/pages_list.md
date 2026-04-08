# 📄 TraceX: Page List & UI Architecture

Comprehensive inventory of all pages and views to be implemented in the TraceX frontend.

## 🔐 Auth & Identity
1. **`/login`**: Secure entry with email/SSO options.
2. **`/signup`**: User/Organization registration.
3. **`/forgot-password`**: Identity recovery flow.

## 🏠 Project Workspace (High Level)
4. **`/dashboard`**: Global analytics, active bug count, and recent activity feed.
5. **`/projects`**: Grid/List view of all accessible projects. Includes "New Project" Modal trigger.
6. **`/settings`**: Individual user profile, notification preferences, and team roles.

## 📁 Project Detail (Deep Dive)
7. **`/projects/:id/overview`**: Summary, key stats, and module breakdown.
8. **`/projects/:id/modules`**: List view of categorized components. Includes "New Module" Modal trigger.
9. **`/projects/:id/bugs`**: The master bug ledger for this specific project. Includes "New Bug" Modal/Page trigger.
10. **`/projects/:id/members`**: Management UI for adding/removing team members.
11. **`/projects/:id/settings`**: Configure project name, description, and visibility (Public/Private).

## 🐞 Bug Management (Core Engine)
12. **`/bugs/:id`**: Dedicated bug detail page.
    - Title & Metadata Header.
    - Side-panel (Assignee, Status, Severity, Priority).
    - Main Content (Description, Replication Steps, Stack Trace).
    - Footer / Tabs (Comments, Attachments, Logs, History).
13. **`/bugs/report`**: Flow for creating a new bug with pre-filled context if coming from a project.

## ⚙️ Administration (Project Admin)
14. **`/team`**: View and manage all users within the current system workspace.
15. **`/admin/logs`**: System-wide audit trail for security.

## 🔔 Utility & Helpers
16. **`404 Not Found`**: Brand-aligned error page.
17. **`Notifications Sidebar`**: Global overlay for real-time alerts.
18. **`Command Palette`**: Global navigation shortcut (Cmd+K).
