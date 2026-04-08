# TraceX: Authentication & User Management Flow

## Overview
TraceX uses an **admin-invite-only** model. There is no public signup. One seed admin is created via API, and all other users are invited by admin with pre-assigned projects, roles, and job positions.

---

## User Roles
| Role | Permissions |
|------|------------|
| **Admin** | Full access — create projects, invite users, assign roles, manage settings, view audit logs, delete anything |
| **Developer** | View assigned projects, manage bugs, update status, submit proof, add remarks |
| **Tester** | Report bugs, verify fixes, change bug status to Closed, add remarks |

## Job Positions (Department)
- Frontend
- Backend
- Fullstack
- DevOps
- Design
- QA

---

## Flow

### Step 1: Seed Admin (One-Time Setup)

**API Endpoint:** `POST /api/auth/seed`

Called once during initial deployment. Creates the first admin user.

```json
// Request
{
  "name": "Pandiselvam",
  "email": "pandiselvam@tracex.dev",
  "password": "Admin@123456"
}

// Response
{
  "success": true,
  "user": {
    "id": "usr-001",
    "name": "Pandiselvam",
    "email": "pandiselvam@tracex.dev",
    "role": "admin",
    "status": "active"
  },
  "token": "jwt-token-here"
}
```

**Rules:**
- Only works if no admin exists in the system
- Returns 409 if admin already seeded
- Password must meet minimum requirements (8 chars, 1 uppercase, 1 number)

---

### Step 2: Admin Login

**API Endpoint:** `POST /api/auth/login`

```json
// Request
{
  "email": "pandiselvam@tracex.dev",
  "password": "Admin@123456"
}

// Response
{
  "success": true,
  "user": {
    "id": "usr-001",
    "name": "Pandiselvam",
    "email": "pandiselvam@tracex.dev",
    "role": "admin",
    "position": "fullstack",
    "status": "active"
  },
  "accessToken": "jwt-access-token",
  "refreshToken": "jwt-refresh-token"
}
```

---

### Step 3: Admin Invites User

**API Endpoint:** `POST /api/users/invite`

Admin fills the invite form with: name, email, role, job position, assigned projects.

```json
// Request (Auth: Bearer admin-token)
{
  "name": "Arjun",
  "email": "arjun@tracex.dev",
  "role": "developer",
  "position": "backend",
  "projects": ["proj-001", "proj-002"],
  "tempPassword": "Welcome@2026"
}

// Response
{
  "success": true,
  "user": {
    "id": "usr-002",
    "name": "Arjun",
    "email": "arjun@tracex.dev",
    "role": "developer",
    "position": "backend",
    "status": "invited",
    "mustChangePassword": true,
    "projects": ["proj-001", "proj-002"]
  },
  "inviteEmailSent": true
}
```

**What happens:**
1. User record created with `status: "invited"` and `mustChangePassword: true`
2. User is assigned to specified projects with given role
3. System sends invitation email containing:
   - Welcome message
   - Login URL
   - Temporary password
   - Instruction to change password on first login

**Invitation Email Template:**
```
Subject: You've been invited to TraceX

Hi Arjun,

You've been invited to join TraceX as a Developer (Backend).

Your login credentials:
Email: arjun@tracex.dev
Temporary Password: Welcome@2026

Login here: https://tracex.dev/login

You'll be asked to set a new password on your first login.

— TraceX Team
```

---

### Step 4: Invited User First Login

**API Endpoint:** `POST /api/auth/login`

User logs in with temporary password. Response includes `mustChangePassword: true`.

```json
// Response
{
  "success": true,
  "user": {
    "id": "usr-002",
    "name": "Arjun",
    "email": "arjun@tracex.dev",
    "role": "developer",
    "status": "invited",
    "mustChangePassword": true
  },
  "accessToken": "jwt-token-limited",
  "requirePasswordChange": true
}
```

**Frontend behavior:**
- If `requirePasswordChange: true`, redirect to **Force Change Password** page
- The limited token only allows the password change endpoint — no other API access

---

### Step 5: Force Change Password

**API Endpoint:** `POST /api/auth/change-password`

```json
// Request (Auth: Bearer limited-token)
{
  "currentPassword": "Welcome@2026",
  "newPassword": "Arjun@Secure123",
  "confirmPassword": "Arjun@Secure123"
}

// Response
{
  "success": true,
  "user": {
    "id": "usr-002",
    "name": "Arjun",
    "email": "arjun@tracex.dev",
    "role": "developer",
    "status": "active",
    "mustChangePassword": false
  },
  "accessToken": "jwt-full-access-token",
  "refreshToken": "jwt-refresh-token"
}
```

**What happens:**
1. Password updated
2. `status` changes from `"invited"` to `"active"`
3. `mustChangePassword` set to `false`
4. New full-access tokens issued
5. User redirected to Dashboard

---

### Step 6: Normal Login (After Password Changed)

Same `POST /api/auth/login` — returns `requirePasswordChange: false`, full access granted, redirect to Dashboard.

---

## All API Endpoints

### Auth
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/seed` | Create first admin (one-time) | None |
| POST | `/api/auth/login` | Login with email/password | None |
| POST | `/api/auth/change-password` | Change password (forced or voluntary) | Bearer |
| POST | `/api/auth/refresh` | Refresh access token | Refresh Token |
| POST | `/api/auth/logout` | Invalidate tokens | Bearer |
| POST | `/api/auth/forgot-password` | Send password reset email | None |
| POST | `/api/auth/reset-password` | Reset password with token from email | None |

### Users (Admin Only)
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/users/invite` | Invite new user | Admin |
| GET | `/api/users` | List all users | Admin |
| GET | `/api/users/:id` | Get user details | Admin |
| PATCH | `/api/users/:id` | Update user role/position/projects | Admin |
| DELETE | `/api/users/:id` | Remove user | Admin |
| POST | `/api/users/:id/resend-invite` | Resend invitation email | Admin |
| PATCH | `/api/users/:id/deactivate` | Deactivate user account | Admin |

### User–Project Assignment (Admin Only)
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/users/:id/projects` | Get all projects assigned to a user | Admin |
| POST | `/api/users/:id/projects` | Assign user to one or multiple projects | Admin |
| DELETE | `/api/users/:id/projects/:projectId` | Remove user from a specific project | Admin |
| PUT | `/api/users/:id/projects` | Replace all project assignments (bulk reassign) | Admin |
| GET | `/api/projects/:id/members` | Get all members assigned to a project | Admin |
| POST | `/api/projects/:id/members` | Add one or multiple members to a project | Admin |
| DELETE | `/api/projects/:id/members/:userId` | Remove a member from a project | Admin |

### Profile (Authenticated User)
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/profile` | Get own profile | Bearer |
| PATCH | `/api/profile` | Update own profile (name, bio, links) | Bearer |
| PATCH | `/api/profile/password` | Change own password | Bearer |

---

## User Statuses
| Status | Meaning |
|--------|---------|
| `invited` | User created by admin, has not changed temp password yet |
| `active` | User has logged in and set their own password |
| `inactive` | Deactivated by admin — cannot login |

---

## Token Strategy
- **Access Token:** JWT, 15 min expiry, contains user ID, role, permissions
- **Refresh Token:** JWT, 7 day expiry, stored in httpOnly cookie
- **Limited Token:** JWT, 10 min expiry, only allows `/auth/change-password` — issued when `mustChangePassword: true`

---

## Password Rules
- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 number
- At least 1 special character
- Cannot be same as email
- Cannot reuse last 3 passwords

---

## Frontend Pages Needed

| Page | Route | Purpose |
|------|-------|---------|
| Login | `/login` | Email + password login (existing) |
| Force Change Password | `/change-password` | Shown after first login with temp password |
| Forgot Password | `/forgot-password` | Request reset email (existing) |
| Reset Password | `/reset-password?token=xxx` | Set new password from email link |

**Remove:** Signup page (no public registration)

---

## Database Schema (User Table)

```sql
CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(255) UNIQUE NOT NULL,
  password    VARCHAR(255) NOT NULL, -- bcrypt hash
  role        ENUM('admin', 'developer', 'tester') NOT NULL,
  position    ENUM('frontend', 'backend', 'fullstack', 'devops', 'design', 'qa') NOT NULL,
  status      ENUM('invited', 'active', 'inactive') DEFAULT 'invited',
  must_change_password BOOLEAN DEFAULT true,
  bio         TEXT,
  location    VARCHAR(100),
  timezone    VARCHAR(50) DEFAULT 'Asia/Kolkata',
  avatar_url  VARCHAR(500),
  last_active TIMESTAMP,
  created_at  TIMESTAMP DEFAULT NOW(),
  updated_at  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE user_projects (
  user_id    UUID REFERENCES users(id),
  project_id UUID REFERENCES projects(id),
  assigned_at TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY (user_id, project_id)
);

CREATE TABLE password_history (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES users(id),
  password   VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## Project Assignment Flow

### During Invite
Admin selects projects while inviting. User is auto-assigned to those projects on creation.

### After Invite — Reassign Anytime
Admin can assign/remove projects for any user at any time from:
1. **Team page** → click member → Edit → change projects
2. **Project bugs page** → project members section → add/remove

### Assign User to Multiple Projects

**API Endpoint:** `POST /api/users/:id/projects`

```json
// Request (Auth: Bearer admin-token)
{
  "projectIds": ["proj-003", "proj-004", "proj-005"]
}

// Response
{
  "success": true,
  "user": "usr-002",
  "assignedProjects": [
    { "projectId": "proj-001", "name": "TraceX Core", "assignedAt": "2026-01-15" },
    { "projectId": "proj-002", "name": "Payment Gateway", "assignedAt": "2026-01-15" },
    { "projectId": "proj-003", "name": "Mobile App", "assignedAt": "2026-04-06" },
    { "projectId": "proj-004", "name": "Auth Service", "assignedAt": "2026-04-06" },
    { "projectId": "proj-005", "name": "Analytics Dashboard", "assignedAt": "2026-04-06" }
  ],
  "totalProjects": 5
}
```

### Remove User from a Project

**API Endpoint:** `DELETE /api/users/:id/projects/:projectId`

```json
// Response
{
  "success": true,
  "message": "User removed from project",
  "remainingProjects": 4
}
```

**Rules:**
- Cannot remove last admin from a project (must have at least 1 admin)
- Removing a user from a project unassigns all their bugs in that project
- Admin gets confirmation dialog before removal

### Bulk Replace All Assignments

**API Endpoint:** `PUT /api/users/:id/projects`

Replaces ALL project assignments with the new list. Useful for reassigning a user's entire workload.

```json
// Request
{
  "projectIds": ["proj-001", "proj-006"]
}

// Response
{
  "success": true,
  "removed": ["proj-002", "proj-003"],
  "added": ["proj-006"],
  "kept": ["proj-001"],
  "assignedProjects": [
    { "projectId": "proj-001", "name": "TraceX Core" },
    { "projectId": "proj-006", "name: "Legacy CRM" }
  ]
}
```

### Add Members to a Project

**API Endpoint:** `POST /api/projects/:id/members`

```json
// Request
{
  "userIds": ["usr-002", "usr-003", "usr-005"]
}

// Response
{
  "success": true,
  "project": "proj-003",
  "members": [
    { "userId": "usr-001", "name": "Pandiselvam", "role": "admin", "assignedAt": "2026-02-10" },
    { "userId": "usr-002", "name": "Arjun", "role": "developer", "assignedAt": "2026-04-06" },
    { "userId": "usr-003", "name": "Divya", "role": "developer", "assignedAt": "2026-04-06" },
    { "userId": "usr-005", "name": "Sneha", "role": "tester", "assignedAt": "2026-04-06" }
  ],
  "totalMembers": 4
}
```

---

## Assignment Rules

| Rule | Description |
|------|------------|
| **Multi-project** | A user can be assigned to unlimited projects simultaneously |
| **Multi-member** | A project can have unlimited members |
| **Role-based visibility** | Users only see bugs/data for their assigned projects |
| **Admin override** | Admin sees all projects regardless of assignment |
| **Auto-unassign bugs** | When removed from project, user's bugs get unassigned (moved to backlog) |
| **Audit logged** | All assignment changes are recorded in audit logs |
| **No self-removal** | Admin cannot remove themselves from a project if they are the only admin |

---

## Frontend UI Needed

### Team Page — Assign Projects Modal
When admin clicks "Edit" on a team member:
- Shows current assigned projects as checked
- All projects listed with checkboxes
- Multi-select to add/remove
- Save button bulk-updates assignments

### Project Bugs Page — Members Section
- Small "Members" chip showing count
- Click to see assigned members
- "+ Add member" to assign from user list
- Remove member with confirmation

---

## Invite Flow Summary

```
Admin seeds → Admin logs in → Admin invites user (name, email, role, position, projects, temp password)
→ System sends email with credentials → User logs in with temp password
→ System detects mustChangePassword → Redirect to Change Password page
→ User sets new password → Status becomes "active" → Full access granted → Dashboard
```

## Assignment Flow Summary

```
Admin goes to Team page → Clicks member → Edit → Select/deselect projects → Save
OR
Admin goes to Project bugs page → Members → Add member → Select users → Assign
→ Users immediately see the project in their sidebar/dashboard
→ Removing a user unassigns their bugs in that project
→ All changes logged in audit trail
```
