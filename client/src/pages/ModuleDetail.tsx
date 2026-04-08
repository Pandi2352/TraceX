import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import {
  Plus,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  MoreHorizontal,
  Bug,
  Eye,
  Trash2,
  Pencil,
  Filter,
} from "lucide-react";
import Modal from "../components/ui/Modal";
import Dropdown from "../components/ui/Dropdown";
import Breadcrumb from "../components/ui/Breadcrumb";

type BugStatus = "open" | "in_progress" | "resolved" | "closed";
type Priority = "P0" | "P1" | "P2" | "P3";
type Severity = "critical" | "major" | "minor" | "trivial";
type SortField = "title" | "priority" | "severity" | "status" | "updated";
type SortDir = "asc" | "desc";

interface BugItem {
  id: string;
  title: string;
  description: string;
  status: BugStatus;
  priority: Priority;
  severity: Severity;
  assignee: string;
  reporter: string;
  created: string;
  updated: string;
}

const modulesMap: Record<string, { name: string; description: string; projectId: string; projectName: string }> = {
  "mod-001": { name: "Authentication", description: "Login, signup, password reset, session management", projectId: "proj-001", projectName: "TraceX Core" },
  "mod-002": { name: "Dashboard UI", description: "Charts, stat cards, activity feed rendering", projectId: "proj-001", projectName: "TraceX Core" },
  "mod-003": { name: "Bug Engine", description: "Core bug CRUD, lifecycle management, state transitions", projectId: "proj-001", projectName: "TraceX Core" },
  "mod-004": { name: "API Gateway", description: "REST endpoints, rate limiting, request validation", projectId: "proj-001", projectName: "TraceX Core" },
  "mod-005": { name: "Notifications", description: "Email, push, and in-app notification delivery", projectId: "proj-001", projectName: "TraceX Core" },
  "mod-006": { name: "File Uploads", description: "Attachment handling, storage, preview generation", projectId: "proj-001", projectName: "TraceX Core" },
  "mod-007": { name: "Stripe Integration", description: "Payment intent, webhooks, refund handling", projectId: "proj-002", projectName: "Payment Gateway" },
  "mod-008": { name: "Razorpay Integration", description: "Order creation, callback verification", projectId: "proj-002", projectName: "Payment Gateway" },
  "mod-009": { name: "Invoice Engine", description: "PDF generation, tax calculation, templates", projectId: "proj-002", projectName: "Payment Gateway" },
  "mod-010": { name: "Subscription Manager", description: "Plan management, billing cycles, usage tracking", projectId: "proj-002", projectName: "Payment Gateway" },
  "mod-011": { name: "Navigation", description: "Tab bar, stack navigation, deep linking", projectId: "proj-003", projectName: "Mobile App" },
  "mod-012": { name: "Push Notifications", description: "FCM/APNs setup, token management, payload handling", projectId: "proj-003", projectName: "Mobile App" },
  "mod-013": { name: "Offline Sync", description: "Local DB, queue management, conflict resolution", projectId: "proj-003", projectName: "Mobile App" },
  "mod-014": { name: "Camera & Media", description: "Photo capture, gallery picker, image compression", projectId: "proj-003", projectName: "Mobile App" },
  "mod-015": { name: "App Settings", description: "Theme toggle, language, cache management", projectId: "proj-003", projectName: "Mobile App" },
  "mod-016": { name: "OAuth2 Provider", description: "Authorization code flow, token issuance, refresh", projectId: "proj-004", projectName: "Auth Service" },
  "mod-017": { name: "SSO Gateway", description: "SAML, OpenID Connect, identity federation", projectId: "proj-004", projectName: "Auth Service" },
  "mod-018": { name: "Session Manager", description: "Token rotation, device tracking, revocation", projectId: "proj-004", projectName: "Auth Service" },
  "mod-019": { name: "Chart Engine", description: "Line, bar, pie chart rendering with D3", projectId: "proj-005", projectName: "Analytics Dashboard" },
  "mod-020": { name: "Report Builder", description: "Custom report templates, export to PDF/CSV", projectId: "proj-005", projectName: "Analytics Dashboard" },
  "mod-021": { name: "Data Connectors", description: "PostgreSQL, MongoDB, REST API data sources", projectId: "proj-005", projectName: "Analytics Dashboard" },
  "mod-022": { name: "Customer Profiles", description: "Contact management, company associations", projectId: "proj-006", projectName: "Legacy CRM" },
  "mod-023": { name: "Deal Pipeline", description: "Stage tracking, probability scoring, forecasting", projectId: "proj-006", projectName: "Legacy CRM" },
  "mod-024": { name: "Email Integration", description: "SMTP relay, template engine, tracking pixels", projectId: "proj-006", projectName: "Legacy CRM" },
  "mod-025": { name: "Activity Logs", description: "User actions, entity changes, audit trail", projectId: "proj-006", projectName: "Legacy CRM" },
  "mod-026": { name: "Reporting", description: "Sales reports, pipeline analytics, team performance", projectId: "proj-006", projectName: "Legacy CRM" },
  "mod-027": { name: "Task Manager", description: "Follow-ups, reminders, calendar sync", projectId: "proj-006", projectName: "Legacy CRM" },
  "mod-028": { name: "Import/Export", description: "CSV import, bulk operations, data migration tools", projectId: "proj-006", projectName: "Legacy CRM" },
  "mod-029": { name: "Permissions", description: "Role-based access, field-level security, sharing rules", projectId: "proj-006", projectName: "Legacy CRM" },
};

const mockBugs: Record<string, BugItem[]> = {
  "mod-001": [
    { id: "BUG-101", title: "Session token not refreshing after idle timeout", description: "Users get logged out after 15 min even when active", status: "open", priority: "P0", severity: "critical", assignee: "Karthik", reporter: "Divya", created: "2026-03-25", updated: "2026-04-02" },
    { id: "BUG-102", title: "OAuth callback fails on Safari", description: "Google OAuth redirect returns 400 on Safari browser", status: "in_progress", priority: "P1", severity: "major", assignee: "Arjun", reporter: "Sneha", created: "2026-03-28", updated: "2026-04-01" },
    { id: "BUG-103", title: "Password reset email has broken link", description: "Reset link points to wrong domain in staging", status: "in_progress", priority: "P1", severity: "major", assignee: "Karthik", reporter: "Pandiselvam", created: "2026-03-30", updated: "2026-04-01" },
    { id: "BUG-104", title: "Login rate limiter too aggressive", description: "Blocks legitimate users after 3 attempts, should be 5", status: "open", priority: "P2", severity: "minor", assignee: "Arjun", reporter: "Ravi", created: "2026-04-01", updated: "2026-04-02" },
    { id: "BUG-105", title: "Signup form doesn't trim whitespace in email", description: "Leading/trailing spaces cause validation to fail", status: "resolved", priority: "P3", severity: "trivial", assignee: "Divya", reporter: "Sneha", created: "2026-03-20", updated: "2026-03-28" },
    { id: "BUG-106", title: "Remember me checkbox state not persisted", description: "Checkbox resets on page refresh", status: "open", priority: "P2", severity: "minor", assignee: "Karthik", reporter: "Ravi", created: "2026-04-02", updated: "2026-04-02" },
  ],
  "mod-003": [
    { id: "BUG-301", title: "Bug status resets when editing description", description: "Changing description reverts status to open", status: "open", priority: "P0", severity: "critical", assignee: "Pandiselvam", reporter: "Divya", created: "2026-03-29", updated: "2026-04-02" },
    { id: "BUG-302", title: "Closed bugs reappear in open filter", description: "Closed bugs show up when filtering by open status", status: "in_progress", priority: "P1", severity: "major", assignee: "Arjun", reporter: "Karthik", created: "2026-03-30", updated: "2026-04-01" },
  ],
};

const bugStatusConfig: Record<BugStatus, { label: string; className: string }> = {
  open: { label: "Open", className: "bg-error/10 text-error" },
  in_progress: { label: "In Progress", className: "bg-warning/10 text-warning" },
  resolved: { label: "Resolved", className: "bg-success/10 text-success" },
  closed: { label: "Closed", className: "bg-surface-3 text-text-muted" },
};

const priorityConfig: Record<Priority, { label: string; className: string }> = {
  P0: { label: "P0", className: "bg-error/10 text-error" },
  P1: { label: "P1", className: "bg-warning/10 text-warning" },
  P2: { label: "P2", className: "bg-accent/10 text-accent" },
  P3: { label: "P3", className: "bg-surface-3 text-text-muted" },
};

const severityConfig: Record<Severity, { label: string; className: string }> = {
  critical: { label: "Critical", className: "bg-error/10 text-error" },
  major: { label: "Major", className: "bg-warning/10 text-warning" },
  minor: { label: "Minor", className: "bg-accent/10 text-accent" },
  trivial: { label: "Trivial", className: "bg-surface-3 text-text-muted" },
};

const priorityOrder: Record<Priority, number> = { P0: 0, P1: 1, P2: 2, P3: 3 };
const severityOrder: Record<Severity, number> = { critical: 0, major: 1, minor: 2, trivial: 3 };
const statusOrder: Record<BugStatus, number> = { open: 0, in_progress: 1, resolved: 2, closed: 3 };

const statusFilterOptions = [
  { value: "all" as const, label: "All Status" },
  { value: "open" as const, label: "Open" },
  { value: "in_progress" as const, label: "In Progress" },
  { value: "resolved" as const, label: "Resolved" },
  { value: "closed" as const, label: "Closed" },
];

const priorityFilterOptions = [
  { value: "all" as const, label: "All Priority" },
  { value: "P0" as const, label: "P0 — Critical" },
  { value: "P1" as const, label: "P1 — High" },
  { value: "P2" as const, label: "P2 — Medium" },
  { value: "P3" as const, label: "P3 — Low" },
];

export default function ModuleDetail() {
  const { projectId, moduleId } = useParams();
  const mod = modulesMap[moduleId || ""];
  const bugs = mockBugs[moduleId || ""] || [];

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<BugStatus | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "all">("all");
  const [sortField, setSortField] = useState<SortField>("updated");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    function handleClick() { setOpenMenu(null); }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  if (!mod) {
    return (
      <div className="py-12 text-center text-text-muted">
        <p>Module not found.</p>
      </div>
    );
  }

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  }

  const filtered = bugs
    .filter((b) => {
      if (search) {
        const q = search.toLowerCase();
        if (!b.title.toLowerCase().includes(q) && !b.id.toLowerCase().includes(q) && !b.assignee.toLowerCase().includes(q)) return false;
      }
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (priorityFilter !== "all" && b.priority !== priorityFilter) return false;
      return true;
    })
    .sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      switch (sortField) {
        case "title": return a.title.localeCompare(b.title) * dir;
        case "priority": return (priorityOrder[a.priority] - priorityOrder[b.priority]) * dir;
        case "severity": return (severityOrder[a.severity] - severityOrder[b.severity]) * dir;
        case "status": return (statusOrder[a.status] - statusOrder[b.status]) * dir;
        case "updated": return (new Date(a.updated).getTime() - new Date(b.updated).getTime()) * dir;
        default: return 0;
      }
    });

  function SortIcon({ field }: { field: SortField }) {
    if (sortField !== field) return <ArrowUpDown size={13} className="text-text-muted" />;
    return sortDir === "asc" ? <ArrowUp size={13} className="text-accent" /> : <ArrowDown size={13} className="text-accent" />;
  }

  return (
    <div className="space-y-5">
      <Breadcrumb items={[
        { label: "Projects", path: "/projects" },
        { label: mod.projectName, path: `/projects/${projectId}` },
        { label: mod.name },
      ]} />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-text-primary">{mod.name}</h1>
          <p className="text-sm text-text-secondary mt-0.5">{mod.description}</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150"
        >
          <Plus size={14} />
          <span>Report Bug</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-sm px-3 py-1.5 rounded-md bg-surface-2 border border-border text-sm focus-within:border-accent transition-colors duration-150">
          <Search size={14} className="text-text-muted shrink-0" />
          <input
            type="text"
            placeholder="Search bugs, IDs, assignees..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted"
          />
        </div>
        <Dropdown
          options={statusFilterOptions}
          value={statusFilter}
          onChange={setStatusFilter}
          icon={<Filter size={13} className="text-text-muted" />}
        />
        <Dropdown
          options={priorityFilterOptions}
          value={priorityFilter}
          onChange={setPriorityFilter}
        />
      </div>

      {/* Table */}
      <div className="rounded-md border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface-3/50 border-b border-border text-left">
              <th className="px-4 py-2.5 font-semibold text-text-secondary w-[90px]">ID</th>
              <th className="px-4 py-2.5 font-semibold text-text-secondary">
                <button onClick={() => handleSort("title")} className="flex items-center gap-1.5 cursor-pointer hover:text-text-primary transition-colors">
                  Title <SortIcon field="title" />
                </button>
              </th>
              <th className="px-4 py-2.5 font-semibold text-text-secondary w-[100px]">
                <button onClick={() => handleSort("status")} className="flex items-center gap-1.5 cursor-pointer hover:text-text-primary transition-colors">
                  Status <SortIcon field="status" />
                </button>
              </th>
              <th className="px-4 py-2.5 font-semibold text-text-secondary w-[80px]">
                <button onClick={() => handleSort("priority")} className="flex items-center gap-1.5 cursor-pointer hover:text-text-primary transition-colors">
                  Priority <SortIcon field="priority" />
                </button>
              </th>
              <th className="px-4 py-2.5 font-semibold text-text-secondary w-[90px]">
                <button onClick={() => handleSort("severity")} className="flex items-center gap-1.5 cursor-pointer hover:text-text-primary transition-colors">
                  Severity <SortIcon field="severity" />
                </button>
              </th>
              <th className="px-4 py-2.5 font-semibold text-text-secondary w-[100px]">Assignee</th>
              <th className="px-4 py-2.5 font-semibold text-text-secondary w-[100px]">Reporter</th>
              <th className="px-4 py-2.5 font-semibold text-text-secondary w-[100px]">
                <button onClick={() => handleSort("updated")} className="flex items-center gap-1.5 cursor-pointer hover:text-text-primary transition-colors">
                  Updated <SortIcon field="updated" />
                </button>
              </th>
              <th className="px-4 py-2.5 w-[44px]" />
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-text-muted">
                  <Bug size={28} className="mx-auto mb-2 text-text-muted/50" />
                  <p>No bugs found.</p>
                </td>
              </tr>
            ) : (
              filtered.map((bug, i) => {
                const status = bugStatusConfig[bug.status];
                const priority = priorityConfig[bug.priority];
                const severity = severityConfig[bug.severity];

                return (
                  <tr
                    key={bug.id}
                    className={`border-b border-border hover:bg-surface-3/30 transition-colors duration-100 cursor-pointer ${i === filtered.length - 1 ? "border-b-0" : ""}`}
                  >
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-text-muted">{bug.id}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="min-w-0">
                        <p className="font-medium text-text-primary truncate">{bug.title}</p>
                        <p className="text-xs text-text-muted truncate max-w-[320px]">{bug.description}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-md ${status.className}`}>{status.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-md ${priority.className}`}>{priority.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-md ${severity.className}`}>{severity.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-text-secondary">{bug.assignee}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-text-secondary">{bug.reporter}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-text-muted">{bug.updated}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="relative">
                        <button
                          onClick={(e) => { e.stopPropagation(); setOpenMenu(openMenu === bug.id ? null : bug.id); }}
                          className="flex items-center justify-center w-7 h-7 cursor-pointer text-text-muted hover:bg-surface-3/60 hover:text-text-primary transition-colors duration-150"
                        >
                          <MoreHorizontal size={15} />
                        </button>
                        {openMenu === bug.id && (
                          <div className="absolute right-0 top-8 z-50 w-40 py-1 rounded-md bg-surface-2 border border-border">
                            <button className="w-full flex items-center gap-2 px-3 py-1.5 cursor-pointer text-xs text-text-secondary hover:bg-surface-3/60 hover:text-text-primary transition-colors">
                              <Eye size={13} /> View Bug
                            </button>
                            <button className="w-full flex items-center gap-2 px-3 py-1.5 cursor-pointer text-xs text-text-secondary hover:bg-surface-3/60 hover:text-text-primary transition-colors">
                              <Pencil size={13} /> Edit Bug
                            </button>
                            <div className="my-1 border-t border-border" />
                            <button className="w-full flex items-center gap-2 px-3 py-1.5 cursor-pointer text-xs text-error hover:bg-error/5 transition-colors">
                              <Trash2 size={13} /> Delete Bug
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="text-xs text-text-muted px-1">
        {filtered.length} bug{filtered.length !== 1 && "s"}
      </div>

      {/* Report Bug Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Report Bug">
        <form onSubmit={(e) => { e.preventDefault(); setModalOpen(false); }} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Title</label>
            <input type="text" placeholder="Short description of the bug" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Description</label>
            <textarea rows={3} placeholder="Steps to reproduce, expected vs actual behavior" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors resize-none placeholder:text-text-muted" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Priority</label>
              <select className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors">
                <option>P0 — Critical</option>
                <option>P1 — High</option>
                <option>P2 — Medium</option>
                <option>P3 — Low</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Severity</label>
              <select className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors">
                <option>Critical</option>
                <option>Major</option>
                <option>Minor</option>
                <option>Trivial</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Assignee</label>
              <input type="text" placeholder="Who should fix this?" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Reporter</label>
              <input type="text" placeholder="Your name" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 rounded-md cursor-pointer text-sm text-text-secondary border border-border hover:bg-surface-3/60 transition-colors duration-150">
              Cancel
            </button>
            <button type="submit" className="px-3 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150">
              Submit Bug
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
