import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  MoreHorizontal,
  Layers,
  Bug,
  Trash2,
  Pencil,
} from "lucide-react";
import Modal from "../components/ui/Modal";
import Breadcrumb from "../components/ui/Breadcrumb";

type Status = "active" | "inactive";
type SortField = "name" | "bugs" | "updated";
type SortDir = "asc" | "desc";

interface Module {
  id: string;
  name: string;
  description: string;
  status: Status;
  bugs: { open: number; inProgress: number; resolved: number; closed: number };
  owner: string;
  created: string;
  updated: string;
}

const projectsMap: Record<string, { name: string; description: string }> = {
  "proj-001": { name: "TraceX Core", description: "Main bug tracking platform — core API and frontend" },
  "proj-002": { name: "Payment Gateway", description: "Stripe and Razorpay integration service" },
  "proj-003": { name: "Mobile App", description: "React Native cross-platform mobile client" },
  "proj-004": { name: "Auth Service", description: "OAuth2, SSO, and session management microservice" },
  "proj-005": { name: "Analytics Dashboard", description: "Internal metrics, charts, and reporting UI" },
  "proj-006": { name: "Legacy CRM", description: "Deprecated customer management system — migration pending" },
};

const mockModules: Record<string, Module[]> = {
  "proj-001": [
    { id: "mod-001", name: "Authentication", description: "Login, signup, password reset, session management", status: "active", bugs: { open: 3, inProgress: 2, resolved: 8, closed: 12 }, owner: "Karthik", created: "2026-01-15", updated: "2026-04-01" },
    { id: "mod-002", name: "Dashboard UI", description: "Charts, stat cards, activity feed rendering", status: "active", bugs: { open: 5, inProgress: 1, resolved: 4, closed: 9 }, owner: "Divya", created: "2026-01-20", updated: "2026-04-02" },
    { id: "mod-003", name: "Bug Engine", description: "Core bug CRUD, lifecycle management, state transitions", status: "active", bugs: { open: 2, inProgress: 3, resolved: 6, closed: 11 }, owner: "Pandiselvam", created: "2026-01-22", updated: "2026-03-30" },
    { id: "mod-004", name: "API Gateway", description: "REST endpoints, rate limiting, request validation", status: "active", bugs: { open: 4, inProgress: 1, resolved: 3, closed: 5 }, owner: "Arjun", created: "2026-02-01", updated: "2026-03-28" },
    { id: "mod-005", name: "Notifications", description: "Email, push, and in-app notification delivery", status: "active", bugs: { open: 0, inProgress: 0, resolved: 2, closed: 4 }, owner: "Sneha", created: "2026-02-15", updated: "2026-03-15" },
    { id: "mod-006", name: "File Uploads", description: "Attachment handling, storage, preview generation", status: "inactive", bugs: { open: 0, inProgress: 0, resolved: 0, closed: 0 }, owner: "Ravi", created: "2026-03-01", updated: "2026-03-01" },
  ],
  "proj-002": [
    { id: "mod-007", name: "Stripe Integration", description: "Payment intent, webhooks, refund handling", status: "active", bugs: { open: 4, inProgress: 2, resolved: 10, closed: 15 }, owner: "Arjun", created: "2026-02-01", updated: "2026-04-01" },
    { id: "mod-008", name: "Razorpay Integration", description: "Order creation, callback verification", status: "active", bugs: { open: 3, inProgress: 1, resolved: 5, closed: 8 }, owner: "Karthik", created: "2026-02-05", updated: "2026-03-28" },
    { id: "mod-009", name: "Invoice Engine", description: "PDF generation, tax calculation, templates", status: "active", bugs: { open: 1, inProgress: 0, resolved: 2, closed: 4 }, owner: "Sneha", created: "2026-02-10", updated: "2026-03-20" },
    { id: "mod-010", name: "Subscription Manager", description: "Plan management, billing cycles, usage tracking", status: "active", bugs: { open: 1, inProgress: 0, resolved: 1, closed: 3 }, owner: "Divya", created: "2026-02-15", updated: "2026-03-25" },
  ],
  "proj-003": [
    { id: "mod-011", name: "Navigation", description: "Tab bar, stack navigation, deep linking", status: "active", bugs: { open: 8, inProgress: 4, resolved: 5, closed: 2 }, owner: "Divya", created: "2026-02-10", updated: "2026-04-03" },
    { id: "mod-012", name: "Push Notifications", description: "FCM/APNs setup, token management, payload handling", status: "active", bugs: { open: 5, inProgress: 3, resolved: 4, closed: 1 }, owner: "Arjun", created: "2026-02-15", updated: "2026-04-02" },
    { id: "mod-013", name: "Offline Sync", description: "Local DB, queue management, conflict resolution", status: "active", bugs: { open: 6, inProgress: 2, resolved: 3, closed: 2 }, owner: "Karthik", created: "2026-02-20", updated: "2026-04-01" },
    { id: "mod-014", name: "Camera & Media", description: "Photo capture, gallery picker, image compression", status: "active", bugs: { open: 2, inProgress: 1, resolved: 2, closed: 1 }, owner: "Sneha", created: "2026-03-01", updated: "2026-03-28" },
    { id: "mod-015", name: "App Settings", description: "Theme toggle, language, cache management", status: "inactive", bugs: { open: 1, inProgress: 1, resolved: 1, closed: 2 }, owner: "Ravi", created: "2026-03-05", updated: "2026-03-20" },
  ],
  "proj-004": [
    { id: "mod-016", name: "OAuth2 Provider", description: "Authorization code flow, token issuance, refresh", status: "active", bugs: { open: 2, inProgress: 1, resolved: 5, closed: 8 }, owner: "Karthik", created: "2026-01-20", updated: "2026-03-28" },
    { id: "mod-017", name: "SSO Gateway", description: "SAML, OpenID Connect, identity federation", status: "active", bugs: { open: 1, inProgress: 1, resolved: 4, closed: 6 }, owner: "Arjun", created: "2026-01-25", updated: "2026-03-25" },
    { id: "mod-018", name: "Session Manager", description: "Token rotation, device tracking, revocation", status: "active", bugs: { open: 1, inProgress: 0, resolved: 3, closed: 5 }, owner: "Pandiselvam", created: "2026-02-01", updated: "2026-03-20" },
  ],
  "proj-005": [
    { id: "mod-019", name: "Chart Engine", description: "Line, bar, pie chart rendering with D3", status: "active", bugs: { open: 3, inProgress: 0, resolved: 4, closed: 5 }, owner: "Sneha", created: "2026-03-01", updated: "2026-03-20" },
    { id: "mod-020", name: "Report Builder", description: "Custom report templates, export to PDF/CSV", status: "active", bugs: { open: 2, inProgress: 0, resolved: 3, closed: 4 }, owner: "Divya", created: "2026-03-05", updated: "2026-03-18" },
    { id: "mod-021", name: "Data Connectors", description: "PostgreSQL, MongoDB, REST API data sources", status: "inactive", bugs: { open: 1, inProgress: 0, resolved: 2, closed: 5 }, owner: "Arjun", created: "2026-03-10", updated: "2026-03-15" },
  ],
  "proj-006": [
    { id: "mod-022", name: "Customer Profiles", description: "Contact management, company associations", status: "inactive", bugs: { open: 0, inProgress: 0, resolved: 12, closed: 20 }, owner: "Ravi", created: "2025-06-10", updated: "2026-01-15" },
    { id: "mod-023", name: "Deal Pipeline", description: "Stage tracking, probability scoring, forecasting", status: "inactive", bugs: { open: 0, inProgress: 0, resolved: 8, closed: 15 }, owner: "Karthik", created: "2025-06-15", updated: "2026-01-10" },
    { id: "mod-024", name: "Email Integration", description: "SMTP relay, template engine, tracking pixels", status: "inactive", bugs: { open: 1, inProgress: 0, resolved: 6, closed: 12 }, owner: "Sneha", created: "2025-07-01", updated: "2026-02-14" },
    { id: "mod-025", name: "Activity Logs", description: "User actions, entity changes, audit trail", status: "inactive", bugs: { open: 0, inProgress: 0, resolved: 4, closed: 10 }, owner: "Arjun", created: "2025-07-10", updated: "2025-12-20" },
    { id: "mod-026", name: "Reporting", description: "Sales reports, pipeline analytics, team performance", status: "inactive", bugs: { open: 0, inProgress: 0, resolved: 2, closed: 5 }, owner: "Divya", created: "2025-08-01", updated: "2025-11-30" },
    { id: "mod-027", name: "Task Manager", description: "Follow-ups, reminders, calendar sync", status: "inactive", bugs: { open: 0, inProgress: 0, resolved: 1, closed: 3 }, owner: "Ravi", created: "2025-08-15", updated: "2025-12-10" },
    { id: "mod-028", name: "Import/Export", description: "CSV import, bulk operations, data migration tools", status: "inactive", bugs: { open: 0, inProgress: 0, resolved: 1, closed: 1 }, owner: "Pandiselvam", created: "2025-09-01", updated: "2025-11-15" },
    { id: "mod-029", name: "Permissions", description: "Role-based access, field-level security, sharing rules", status: "inactive", bugs: { open: 0, inProgress: 0, resolved: 0, closed: 1 }, owner: "Karthik", created: "2025-09-10", updated: "2025-10-20" },
  ],
};

const statusConfig: Record<Status, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-success/10 text-success" },
  inactive: { label: "Inactive", className: "bg-surface-3 text-text-muted" },
};

export default function ProjectDetail() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const project = projectsMap[projectId || ""];
  const modules = mockModules[projectId || ""] || [];

  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<SortField>("updated");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    function handleClick() { setOpenMenu(null); }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  if (!project) {
    return (
      <div className="py-12 text-center text-text-muted">
        <p>Project not found.</p>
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

  const filtered = modules
    .filter((m) => {
      if (!search) return true;
      const q = search.toLowerCase();
      return m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q) || m.owner.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      switch (sortField) {
        case "name": return a.name.localeCompare(b.name) * dir;
        case "bugs": return (a.bugs.open - b.bugs.open) * dir;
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
        { label: project.name },
      ]} />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-text-primary">{project.name}</h1>
          <p className="text-sm text-text-secondary mt-0.5">{project.description}</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150"
        >
          <Plus size={14} />
          <span>New Module</span>
        </button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-sm px-3 py-1.5 rounded-md bg-surface-2 border border-border text-sm focus-within:border-accent transition-colors duration-150">
          <Search size={14} className="text-text-muted shrink-0" />
          <input
            type="text"
            placeholder="Search modules..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface-3/50 border-b border-border text-left">
              <th className="px-4 py-2.5 font-semibold text-text-secondary">
                <button onClick={() => handleSort("name")} className="flex items-center gap-1.5 cursor-pointer hover:text-text-primary transition-colors">
                  Module <SortIcon field="name" />
                </button>
              </th>
              <th className="px-4 py-2.5 font-semibold text-text-secondary w-[90px]">Status</th>
              <th className="px-4 py-2.5 font-semibold text-text-secondary w-[100px]">Owner</th>
              <th className="px-4 py-2.5 font-semibold text-text-secondary">
                <button onClick={() => handleSort("bugs")} className="flex items-center gap-1.5 cursor-pointer hover:text-text-primary transition-colors">
                  Bugs <SortIcon field="bugs" />
                </button>
              </th>
              <th className="px-4 py-2.5 font-semibold text-text-secondary w-[100px]">
                <button onClick={() => handleSort("updated")} className="flex items-center gap-1.5 cursor-pointer hover:text-text-primary transition-colors">
                  Updated <SortIcon field="updated" />
                </button>
              </th>
              <th className="px-4 py-2.5 font-semibold text-text-secondary w-[100px]">Created</th>
              <th className="px-4 py-2.5 w-[44px]" />
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-text-muted">
                  <Layers size={28} className="mx-auto mb-2 text-text-muted/50" />
                  <p>No modules found.</p>
                </td>
              </tr>
            ) : (
              filtered.map((mod, i) => {
                const totalBugs = mod.bugs.open + mod.bugs.inProgress + mod.bugs.resolved + mod.bugs.closed;
                const status = statusConfig[mod.status];

                return (
                  <tr
                    key={mod.id}
                    className={`border-b border-border hover:bg-surface-3/30 transition-colors duration-100 ${i === filtered.length - 1 ? "border-b-0" : ""}`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-md bg-accent/10 flex items-center justify-center shrink-0">
                          <Layers size={15} className="text-accent" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-text-primary truncate">{mod.name}</p>
                          <p className="text-xs text-text-muted truncate max-w-[280px]">{mod.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-md ${status.className}`}>{status.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-text-secondary">{mod.owner}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5 text-xs tabular-nums">
                        <span className="font-medium text-error">{mod.bugs.open}</span>
                        <span className="text-warning">{mod.bugs.inProgress}</span>
                        <span className="text-success">{mod.bugs.resolved}</span>
                        <span className="text-text-muted">/ {totalBugs}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-text-muted">{mod.updated}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-text-muted">{mod.created}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="relative">
                        <button
                          onClick={(e) => { e.stopPropagation(); setOpenMenu(openMenu === mod.id ? null : mod.id); }}
                          className="flex items-center justify-center w-7 h-7 cursor-pointer text-text-muted hover:bg-surface-3/60 hover:text-text-primary transition-colors duration-150"
                        >
                          <MoreHorizontal size={15} />
                        </button>
                        {openMenu === mod.id && (
                          <div className="absolute right-0 top-8 z-50 w-40 py-1 rounded-md bg-surface-2 border border-border">
                            <button
                              onClick={(e) => { e.stopPropagation(); setOpenMenu(null); navigate(`/projects/${projectId}/bugs`); }}
                              className="w-full flex items-center gap-2 px-3 py-1.5 cursor-pointer text-xs text-text-secondary hover:bg-surface-3/60 hover:text-text-primary transition-colors"
                            >
                              <Bug size={13} /> View Bugs
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); setOpenMenu(null); }}
                              className="w-full flex items-center gap-2 px-3 py-1.5 cursor-pointer text-xs text-text-secondary hover:bg-surface-3/60 hover:text-text-primary transition-colors"
                            >
                              <Pencil size={13} /> Edit Module
                            </button>
                            <div className="my-1 border-t border-border" />
                            <button
                              onClick={(e) => { e.stopPropagation(); setOpenMenu(null); }}
                              className="w-full flex items-center gap-2 px-3 py-1.5 cursor-pointer text-xs text-error hover:bg-error/5 transition-colors"
                            >
                              <Trash2 size={13} /> Delete Module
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
      <div className="flex items-center justify-between text-xs text-text-muted px-1">
        <span>{filtered.length} module{filtered.length !== 1 && "s"}</span>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1"><span className="w-2 h-2 bg-error" /> Open</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 bg-warning" /> In Progress</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 bg-success" /> Resolved</span>
        </div>
      </div>

      {/* New Module Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Module">
        <form onSubmit={(e) => { e.preventDefault(); setModalOpen(false); }} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Module Name</label>
            <input type="text" placeholder="e.g. Payment Processing" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Description</label>
            <textarea rows={3} placeholder="What does this module cover?" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors resize-none placeholder:text-text-muted" />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Owner</label>
            <input type="text" placeholder="Responsible person" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 rounded-md cursor-pointer text-sm text-text-secondary border border-border hover:bg-surface-3/60 transition-colors duration-150">
              Cancel
            </button>
            <button type="submit" className="px-3 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150">
              Create Module
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
