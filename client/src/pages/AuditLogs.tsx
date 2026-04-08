import { useState, useEffect, useCallback } from "react";
import {
  Search,
  Filter,
  ScrollText,
  Bug,
  FolderKanban,
  Users,
  Settings,
  LogIn,
  LogOut,
  Trash2,
  Plus,
  Pencil,
  Shield,
  CheckCircle2,
  UserPlus,
  UserMinus,
  MessageSquare,
  Key,
} from "lucide-react";
import Dropdown from "../components/ui/Dropdown";
import Loader from "../components/ui/Loader";
import ErrorBanner from "../components/ui/ErrorBanner";
import Pagination from "../components/ui/Pagination";
import { api, ApiError } from "../lib/api";

interface AuditLog {
  _id: string;
  action: string;
  actor: { _id: string; name: string; email: string; role: string };
  resource: string;
  resourceId?: string;
  resourceName?: string;
  project?: string;
  details: string;
  ip?: string;
  createdAt: string;
}

const actionConfig: Record<string, { label: string; icon: React.ReactNode; className: string }> = {
  create: { label: "Created", icon: <Plus size={12} />, className: "bg-success/10 text-success" },
  update: { label: "Updated", icon: <Pencil size={12} />, className: "bg-accent/10 text-accent" },
  delete: { label: "Deleted", icon: <Trash2 size={12} />, className: "bg-error/10 text-error" },
  login: { label: "Logged In", icon: <LogIn size={12} />, className: "bg-accent/10 text-accent" },
  logout: { label: "Logged Out", icon: <LogOut size={12} />, className: "bg-surface-3 text-text-secondary" },
  seed: { label: "Seeded", icon: <Shield size={12} />, className: "bg-success/10 text-success" },
  invite: { label: "Invited", icon: <UserPlus size={12} />, className: "bg-success/10 text-success" },
  deactivate: { label: "Deactivated", icon: <UserMinus size={12} />, className: "bg-warning/10 text-warning" },
  activate: { label: "Activated", icon: <CheckCircle2 size={12} />, className: "bg-success/10 text-success" },
  assign: { label: "Assigned", icon: <UserPlus size={12} />, className: "bg-accent/10 text-accent" },
  remark: { label: "Remark", icon: <MessageSquare size={12} />, className: "bg-accent/10 text-accent" },
  member_added: { label: "Member Added", icon: <UserPlus size={12} />, className: "bg-success/10 text-success" },
  member_removed: { label: "Member Removed", icon: <UserMinus size={12} />, className: "bg-warning/10 text-warning" },
  password_changed: { label: "Password Changed", icon: <Key size={12} />, className: "bg-warning/10 text-warning" },
};

const defaultAction = { label: "Action", icon: <Settings size={12} />, className: "bg-surface-3 text-text-muted" };

const resourceIcons: Record<string, React.ReactNode> = {
  bug: <Bug size={13} />,
  project: <FolderKanban size={13} />,
  user: <Users size={13} />,
  session: <Shield size={13} />,
};

const actionFilterOptions = [
  { value: "all", label: "All Actions" },
  { value: "create", label: "Created" },
  { value: "update", label: "Updated" },
  { value: "delete", label: "Deleted" },
  { value: "login", label: "Login" },
  { value: "logout", label: "Logout" },
  { value: "invite", label: "Invited" },
  { value: "assign", label: "Assigned" },
  { value: "deactivate", label: "Deactivated" },
  { value: "remark", label: "Remark" },
];

const resourceFilterOptions = [
  { value: "all", label: "All Resources" },
  { value: "bug", label: "Bug" },
  { value: "project", label: "Project" },
  { value: "user", label: "User" },
  { value: "session", label: "Session" },
];

export default function AuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [resourceFilter, setResourceFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => { setSearchDebounced(search); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchLogs = useCallback(async () => {
    try {
      setError("");
      const params: Record<string, string> = { page: page.toString(), limit: "20" };
      if (searchDebounced) params.search = searchDebounced;
      if (actionFilter !== "all") params.action = actionFilter;
      if (resourceFilter !== "all") params.resource = resourceFilter;

      const data = await api.getAuditLogs(params);
      setLogs(data.items || []);
      if (data.pagination) {
        setTotal(data.pagination.total);
        setTotalPages(data.pagination.totalPages);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load audit logs");
    } finally { setLoading(false); }
  }, [page, searchDebounced, actionFilter, resourceFilter]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  if (loading) return <Loader fullPage text="Loading audit logs..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Audit Logs</h1>
        <p className="text-sm text-text-secondary mt-0.5">{total} events tracked</p>
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchLogs} />}

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-sm px-3 py-1.5 rounded-md bg-surface-2 border border-border text-sm focus-within:border-accent transition-colors duration-150">
          <Search size={14} className="text-text-muted shrink-0" />
          <input type="text" placeholder="Search details, resources, projects..." value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted" />
        </div>
        <Dropdown options={actionFilterOptions} value={actionFilter} onChange={(v) => { setActionFilter(v); setPage(1); }} icon={<Filter size={13} className="text-text-muted" />} />
        <Dropdown options={resourceFilterOptions} value={resourceFilter} onChange={(v) => { setResourceFilter(v); setPage(1); }} />
      </div>

      {/* Table */}
      <div className="rounded-md border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm whitespace-nowrap">
            <thead>
              <tr className="bg-surface-3/50 border-b border-border text-left">
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Timestamp</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">User</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Action</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Resource</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Details</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">IP</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-text-muted"><ScrollText size={28} className="mx-auto mb-2 text-text-muted/50" /><p>No audit logs found.</p></td></tr>
              ) : logs.map((log, i) => {
                const action = actionConfig[log.action] || defaultAction;
                return (
                  <tr key={log._id} className={`border-b border-border hover:bg-surface-3/30 transition-colors ${i === logs.length - 1 ? "border-b-0" : ""}`}>
                    <td className="px-4 py-3">
                      <span className="text-xs text-text-muted font-mono">{new Date(log.createdAt).toLocaleString()}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-md bg-accent/10 flex items-center justify-center shrink-0">
                          <span className="text-[10px] font-bold text-accent uppercase">{log.actor?.name?.[0] || "?"}</span>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-text-primary">{log.actor?.name || "Unknown"}</p>
                          <p className="text-[10px] text-text-muted">{log.actor?.role}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md ${action.className}`}>
                        {action.icon} {action.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-text-muted">{resourceIcons[log.resource] || <Settings size={13} />}</span>
                        <div>
                          <p className="text-xs text-text-primary">{log.resourceName || log.resource}</p>
                          {log.resourceId && <p className="text-[10px] text-text-muted font-mono">{log.resourceId.slice(-8)}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs text-text-secondary">{log.details}</p>
                      {log.project && <p className="text-[10px] text-accent mt-0.5">{log.project}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-text-muted font-mono">{log.ip || "—"}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
    </div>
  );
}
