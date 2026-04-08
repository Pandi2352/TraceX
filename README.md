<div align="center">

# TraceX

### Project-Wise Bug Tracking System

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-8-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://mongodb.com)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Gemini AI](https://img.shields.io/badge/Gemini_AI-Integrated-8E75B2?style=flat-square&logo=google&logoColor=white)](https://ai.google.dev)

Track bugs across multiple projects with module-level precision. Assign teams, monitor priorities, resolve issues with proof workflows, and get AI-powered insights from your data.

</div>

---

## Screenshots

<details>
<summary><strong>Dashboard</strong> — 9 stat cards + 7 live charts</summary>
<br>
<img src="screenshots/dashboard.png" alt="Dashboard" width="100%">
</details>

<details>
<summary><strong>Projects</strong> — List with color, lead, status toggle, inline actions</summary>
<br>
<img src="screenshots/projects.png" alt="Projects" width="100%">
</details>

<details>
<summary><strong>Bugs</strong> — Paginated list with inline status/source editing</summary>
<br>
<img src="screenshots/bugs.png" alt="Bugs" width="100%">
</details>

<details>
<summary><strong>Bug Activity Timeline</strong> — Full change history with timestamps</summary>
<br>
<img src="screenshots/bug activity.png" alt="Bug Activity Timeline" width="100%">
</details>

<details>
<summary><strong>Assign Members</strong> — Dual-panel member assignment modal</summary>
<br>
<img src="screenshots/assign-members.png" alt="Assign Members" width="100%">
</details>

<details>
<summary><strong>Project Analytics</strong> — Per-project charts and metrics</summary>
<br>
<img src="screenshots/project-level-analytics.png" alt="Project Analytics" width="100%">
</details>

---

## Features

| Category | Features |
|----------|----------|
| **Projects** | CRUD, color coding, lead assignment, tags, dates, member management, analytics dashboard with 7 charts |
| **Bugs** | Full lifecycle (Todo → In Progress → In Review → Complete → Closed), inline status/source editing, P0-P3 priority, source tracking (frontend/backend/api/database/devops) |
| **Remarks** | Threaded remarks on bugs with author tracking, timestamps |
| **Activity Timeline** | Full change history — status, assignee, priority, remarks — with actor + timestamp |
| **Proof of Completion** | Rich text editor with paste-screenshot support, MR/PR links, fix summary |
| **Team** | Invite-only system, role-based access (Admin/Developer/Tester), position tracking, activate/deactivate |
| **Dashboard** | 9 stat cards + 7 live charts — bugs by project, status distribution, priority, weekly trend, source analysis, team workload, projects overview |
| **Project Analytics** | Per-project charts — resolution rate, priority breakdown, source, team workload, tag analysis, weekly trend |
| **Notifications** | In-app (bell icon with count) + email notifications for bug assignments, status changes, remarks. User-configurable preferences |
| **Settings** | Profile (bio, skills, links), password change, notification preferences (email + push toggles), appearance (density, font size, accent color — all live) |
| **Audit Logs** | System-wide action trail — login, logout, CRUD operations, member changes — admin only, paginated, filterable |
| **AI Chatbot** | Gemini-powered assistant queries real bug data. Quick actions: daily summary, P0 bugs, team workload, weekly report, project health. Markdown + table rendering, conversation history, copy responses |
| **Auth** | Admin seed → invite users → temp password email → force change password → JWT (30-day), refresh tokens |
| **Profile** | Own profile with edit (skills, links, bio) + public profiles for any member |
| **Theme** | Customizable accent color (10 presets + hex input), density (compact/comfortable/spacious), font size — persisted to DB |

---

## Tech Stack

```
Frontend    React 19 · TypeScript · Tailwind CSS v4 · Vite 8 · Recharts
Backend     Node.js · Express · TypeScript · MongoDB · Mongoose
Auth        JWT (access + refresh + limited) · bcrypt · httpOnly cookies
AI          Google Gemini 2.0 Flash · Real-time DB context
Email       Nodemailer (SMTP) · HTML templates
```

---

## Project Structure

```
TraceX/
├── client/                    React frontend
│   ├── src/
│   │   ├── components/        Reusable UI (Modal, Dropdown, Pagination, BugTimeline, RichEditor, ChatBot...)
│   │   ├── contexts/          AuthContext · ThemeContext
│   │   ├── lib/               API client (auto-refresh, error handling)
│   │   ├── pages/             All page components
│   │   │   ├── auth/          Login · ChangePassword · ForgotPassword
│   │   │   ├── Dashboard      9 stats + 7 charts
│   │   │   ├── Projects       CRUD + members + analytics
│   │   │   ├── ProjectBugs    Bug list + create + detail + timeline
│   │   │   ├── Bugs           Global cross-project view
│   │   │   ├── Team           Member table + invite
│   │   │   ├── Profile        Own + public profiles
│   │   │   ├── Settings       4 tabs (profile, account, notifications, appearance)
│   │   │   ├── Notifications  In-app feed
│   │   │   └── AuditLogs      Admin action trail
│   │   └── routes.tsx
│   └── package.json
├── server/                    Express backend
│   ├── src/
│   │   ├── config/            DB · CORS · Logger · Env
│   │   ├── constants/         Roles · Statuses · Priorities
│   │   ├── middleware/        Auth · Authorize · Validate · ErrorHandler · RateLimiter
│   │   ├── modules/
│   │   │   ├── auth/          Seed · Login · ChangePassword · Refresh · Logout
│   │   │   ├── users/         Invite · List · Activate · Deactivate
│   │   │   ├── profile/       Own + Public + Update + Preferences
│   │   │   ├── projects/      CRUD · Members · Analytics
│   │   │   ├── bugs/          CRUD · Remarks · Assignee · Activities
│   │   │   ├── notifications/ In-app + Email (preference-aware)
│   │   │   ├── audit-logs/    System-wide action logging
│   │   │   ├── dashboard/     Aggregate stats (cached 30s)
│   │   │   └── ai/            Gemini integration · DB context builder
│   │   ├── routes/            Master router
│   │   └── utils/             ApiError · JWT · Hash · Email · Pagination
│   ├── scripts/               Seed scripts (members, projects, bugs)
│   └── package.json
└── docs/                      Planning docs
```

---

## Getting Started

### Prerequisites

- **Node.js** 18+
- **MongoDB** running on `localhost:27017`
- **Gemini API Key** (free from [Google AI Studio](https://aistudio.google.com/apikey))

### Installation

```bash
# Clone the repo
git clone https://github.com/your-username/TraceX.git
cd TraceX

# Setup server
cd server
npm install
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secrets, SMTP credentials, Gemini API key

# Setup client
cd ../client
npm install
```

### Run Development

```bash
# Terminal 1 — Server (port 5000)
cd server
npm run dev

# Terminal 2 — Client (port 5173/5174)
cd client
npm run dev
```

### Seed Test Data

```bash
cd server

# 1. Create admin account
curl -X POST http://localhost:5000/api/auth/seed \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@tracex.dev","password":"Admin@123456"}'

# 2. Seed everything
npm run seed:all     # 20 members + 20 projects + 30 bugs
```

Individual seeds:
```bash
npm run seed:members    # 20 team members (password: Welcome@2026)
npm run seed:projects   # 20 projects with random member assignments
npm run seed:bugs       # 30 bugs across TraceX Core + Mobile App
```

---

## Environment Variables

```env
NODE_ENV=development
PORT=5000

# Database
MONGO_URI=mongodb://localhost:27017/tracex

# JWT (30-day tokens)
JWT_ACCESS_SECRET=your-access-secret
JWT_REFRESH_SECRET=your-refresh-secret
JWT_LIMITED_SECRET=your-limited-secret
JWT_ACCESS_EXPIRY=30d
JWT_REFRESH_EXPIRY=30d
JWT_LIMITED_EXPIRY=10m

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=noreply@tracex.dev

# Client
CLIENT_URL=http://localhost:5174

# AI
GEMINI_API_KEY=your-gemini-api-key
```

---

## API Endpoints

<details>
<summary><strong>Auth (7 endpoints)</strong></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/seed` | Create first admin |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/change-password` | Change password |
| POST | `/api/auth/refresh` | Refresh token |
| POST | `/api/auth/logout` | Logout |
| POST | `/api/auth/forgot-password` | Request reset |
| POST | `/api/auth/reset-password` | Reset with token |

</details>

<details>
<summary><strong>Users (4 endpoints)</strong></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/users/invite` | Invite user |
| GET | `/api/users` | List (paginated) |
| PATCH | `/api/users/:id/deactivate` | Deactivate |
| PATCH | `/api/users/:id/activate` | Activate |

</details>

<details>
<summary><strong>Profile (3 endpoints)</strong></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/profile` | Own profile |
| GET | `/api/profile/:userId` | Public profile |
| PATCH | `/api/profile` | Update (+ preferences) |

</details>

<details>
<summary><strong>Projects (9 endpoints)</strong></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/projects` | Create |
| GET | `/api/projects` | List (paginated, searchable, sortable) |
| GET | `/api/projects/:id` | Get by ID |
| PATCH | `/api/projects/:id` | Update |
| DELETE | `/api/projects/:id` | Delete (admin) |
| GET | `/api/projects/:id/analytics` | Analytics |
| GET | `/api/projects/:id/members` | List members |
| POST | `/api/projects/:id/members` | Assign member |
| DELETE | `/api/projects/:id/members/:userId` | Remove member |

</details>

<details>
<summary><strong>Bugs (9 endpoints)</strong></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/bugs` | Create |
| GET | `/api/bugs` | Global list (paginated, project filter) |
| GET | `/api/bugs/project/:projectId` | Project bugs |
| GET | `/api/bugs/:id` | Get by ID (with remarks) |
| PATCH | `/api/bugs/:id` | Update |
| DELETE | `/api/bugs/:id` | Delete (admin) |
| POST | `/api/bugs/:id/remarks` | Add remark |
| PATCH | `/api/bugs/:id/assignee` | Change assignee |
| GET | `/api/bugs/:id/activities` | Activity timeline |

</details>

<details>
<summary><strong>Notifications (5 endpoints)</strong></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notifications` | List (paginated) |
| GET | `/api/notifications/unread-count` | Unread count |
| PATCH | `/api/notifications/read-all` | Mark all read |
| PATCH | `/api/notifications/:id/read` | Mark read |
| DELETE | `/api/notifications/:id` | Delete |

</details>

<details>
<summary><strong>Dashboard + Audit + AI (4 endpoints)</strong></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard` | Aggregate stats (cached 30s) |
| GET | `/api/audit-logs` | Audit trail (admin, paginated) |
| POST | `/api/ai/chat` | AI chat with DB context |
| POST | `/api/ai/quick-action` | Pre-built AI reports |

</details>

---

## Auth Flow

```
Admin seeds → Logs in → Invites user (name, email, role, position)
→ System sends email with temp password
→ User logs in → Force change password page
→ Sets new password → TraceX loader → Dashboard
```

---

## License

Private project.

---

<div align="center">

Built with React, Express, MongoDB, and Gemini AI

**TraceX** — Track bugs. Ship faster.

</div>
