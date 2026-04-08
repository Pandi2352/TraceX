import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Filter,
  Bug,
  MessageSquare,
  X,
  History,
} from "lucide-react";
import Dropdown from "../components/ui/Dropdown";
import Modal from "../components/ui/Modal";
import Loader from "../components/ui/Loader";
import ErrorBanner from "../components/ui/ErrorBanner";
import Pagination from "../components/ui/Pagination";
import ConfirmModal from "../components/ui/ConfirmModal";
import BugTimeline from "../components/ui/BugTimeline";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";

type BugStatus = "todo" | "in_progress" | "in_review" | "complete" | "closed";
type Priority = "P0" | "P1" | "P2" | "P3";
type BugSource = "frontend" | "backend" | "api" | "database" | "devops" | "design" | "other";

interface BugItem {
  _id: string;
  bugKey: string;
  title: string;
  description: string;
  priority: Priority;
  status: BugStatus;
  source: BugSource;
  reproductionSteps: string;
  assignee?: { _id: string; name: string };
  reporter?: { _id: string; name: string };
  projectId?: { _id: string; name: string; key: string };
  tags: string[];
  remarks: any[];
  createdAt: string;
  updatedAt: string;
}

const statusConfig: Record<BugStatus, { label: string; className: string }> = {
  todo: { label: "Todo", className: "bg-surface-3 text-text-secondary" },
  in_progress: { label: "In Progress", className: "bg-warning/10 text-warning" },
  in_review: { label: "In Review", className: "bg-accent/10 text-accent" },
  complete: { label: "Complete", className: "bg-success/10 text-success" },
  closed: { label: "Closed", className: "bg-surface-3 text-text-muted" },
};

const priorityConfig: Record<Priority, { label: string; className: string }> = {
  P0: { label: "P0", className: "bg-error/10 text-error" },
  P1: { label: "P1", className: "bg-warning/10 text-warning" },
  P2: { label: "P2", className: "bg-accent/10 text-accent" },
  P3: { label: "P3", className: "bg-surface-3 text-text-muted" },
};

const sourceConfig: Record<BugSource, { label: string; className: string }> = {
  frontend: { label: "Frontend", className: "bg-accent/10 text-accent" },
  backend: { label: "Backend", className: "bg-warning/10 text-warning" },
  api: { label: "API", className: "bg-error/10 text-error" },
  database: { label: "Database", className: "bg-success/10 text-success" },
  devops: { label: "DevOps", className: "bg-surface-3 text-text-secondary" },
  design: { label: "Design", className: "bg-accent/10 text-accent" },
  other: { label: "Other", className: "bg-surface-3 text-text-muted" },
};

const sourceOptions: BugSource[] = ["frontend", "backend", "api", "database", "devops", "design", "other"];

const statusFilterOptions = [
  { value: "all" as const, label: "All Status" },
  { value: "todo" as const, label: "Todo" },
  { value: "in_progress" as const, label: "In Progress" },
  { value: "in_review" as const, label: "In Review" },
  { value: "complete" as const, label: "Complete" },
  { value: "closed" as const, label: "Closed" },
];

const priorityFilterOptions = [
  { value: "all" as const, label: "All Priority" },
  { value: "P0" as const, label: "P0 — Critical" },
  { value: "P1" as const, label: "P1 — High" },
  { value: "P2" as const, label: "P2 — Medium" },
  { value: "P3" as const, label: "P3 — Low" },
];

export default function Bugs() {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === "admin";

  const [bugs, setBugs] = useState<BugItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Filters
  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [statusFilter, setStatusFilter] = useState<BugStatus | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "all">("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [projects, setProjects] = useState<{ _id: string; name: string }[]>([]);

  // Inline editing
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [sourceDropdown, setSourceDropdown] = useState<string | null>(null);

  // Modals
  const [selectedBug, setSelectedBug] = useState<BugItem | null>(null);
  const [deleteBug, setDeleteBug] = useState<BugItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [timelineBug, setTimelineBug] = useState<BugItem | null>(null);
  const [remarkText, setRemarkText] = useState("");
  const [remarkLoading, setRemarkLoading] = useState(false);

  // Debounce
  useEffect(() => {
    const t = setTimeout(() => { setSearchDebounced(search); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  // Fetch projects for filter
  useEffect(() => {
    api.getProjects({ limit: "100" }).then((data) => {
      setProjects((data.items || data).map((p: any) => ({ _id: p._id, name: p.name })));
    }).catch(() => {});
  }, []);

  // Fetch
  const fetchBugs = useCallback(async () => {
    try {
      setError("");
      const params: Record<string, string> = { page: page.toString(), limit: "10" };
      if (searchDebounced) params.search = searchDebounced;
      if (statusFilter !== "all") params.status = statusFilter;
      if (priorityFilter !== "all") params.priority = priorityFilter;
      if (projectFilter !== "all") params.projectId = projectFilter;

      const data = await api.getBugs(params);
      setBugs(data.items || data);
      if (data.pagination) {
        setTotal(data.pagination.total);
        setTotalPages(data.pagination.totalPages);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load bugs");
    } finally {
      setLoading(false);
    }
  }, [searchDebounced, statusFilter, priorityFilter, projectFilter, page]);

  useEffect(() => { fetchBugs(); }, [fetchBugs]);

  useEffect(() => {
    const h = () => { setStatusDropdown(null); setSourceDropdown(null); };
    document.addEventListener("click", h);
    return () => document.removeEventListener("click", h);
  }, []);

  // Actions
  async function handleUpdateBug(bugId: string, updates: any) {
    setBugs((prev) => prev.map((b) => b._id === bugId ? { ...b, ...updates } : b));
    try {
      await api.updateBug(bugId, updates);
      fetchBugs();
    } catch { fetchBugs(); }
  }

  async function handleDeleteBug() {
    if (!deleteBug) return;
    setDeleteLoading(true);
    try { await api.deleteBug(deleteBug._id); setDeleteBug(null); fetchBugs(); }
    catch { /* silent */ }
    finally { setDeleteLoading(false); }
  }

  if (loading) return <Loader fullPage text="Loading bugs..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Global Bugs</h1>
        <p className="text-sm text-text-secondary mt-0.5">{total} bug{total !== 1 && "s"} across all projects</p>
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchBugs} />}

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-sm px-3 py-1.5 rounded-md bg-surface-2 border border-border text-sm focus-within:border-accent transition-colors duration-150">
          <Search size={14} className="text-text-muted shrink-0" />
          <input type="text" placeholder="Search bugs, projects..." value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted" />
        </div>
        <Dropdown
          options={[{ value: "all", label: "All Projects" }, ...projects.map((p) => ({ value: p._id, label: p.name }))]}
          value={projectFilter}
          onChange={(v) => { setProjectFilter(v); setPage(1); }}
          searchable
          searchPlaceholder="Search projects..."
        />
        <Dropdown options={statusFilterOptions} value={statusFilter} onChange={(v) => { setStatusFilter(v); setPage(1); }} icon={<Filter size={13} className="text-text-muted" />} />
        <Dropdown options={priorityFilterOptions} value={priorityFilter} onChange={(v) => { setPriorityFilter(v); setPage(1); }} />
      </div>

      {/* Table */}
      <div className="rounded-md border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm whitespace-nowrap">
            <thead>
              <tr className="bg-surface-3/50 border-b border-border text-left">
                <th className="px-4 py-2.5 font-semibold text-text-secondary">ID</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Project</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Bug</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Priority</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Status</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Source</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Assignee</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Updated</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {bugs.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-12 text-center text-text-muted"><Bug size={28} className="mx-auto mb-2 text-text-muted/50" /><p>No bugs found.</p></td></tr>
              ) : bugs.map((bug, i) => (
                <tr
                  key={bug._id}
                  onClick={async () => {
                    try { const full = await api.getBug(bug._id); setSelectedBug(full); }
                    catch { setSelectedBug(bug); }
                  }}
                  className={`border-b border-border hover:bg-surface-3/30 transition-colors duration-100 cursor-pointer ${i === bugs.length - 1 ? "border-b-0" : ""}`}
                >
                  <td className="px-4 py-3"><span className="font-mono text-xs text-text-muted">{bug.bugKey}</span></td>
                  <td className="px-4 py-3">
                    <span
                      onClick={(e) => { e.stopPropagation(); if (bug.projectId) navigate(`/projects/${bug.projectId._id}/bugs`); }}
                      className="text-xs font-medium text-accent cursor-pointer hover:underline"
                    >
                      {bug.projectId?.name || "—"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-text-primary">{bug.title}</p>
                      <p className="text-xs text-text-muted">{bug.description.length > 60 ? bug.description.slice(0, 60) + "..." : bug.description}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3"><span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-md ${priorityConfig[bug.priority].className}`}>{priorityConfig[bug.priority].label}</span></td>

                  {/* Status — inline editable */}
                  <td className="px-4 py-3">
                    <div className="relative">
                      <span onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === bug._id ? null : bug._id); }} className={`inline-block text-xs font-medium px-2 py-0.5 rounded-md cursor-pointer ${statusConfig[bug.status].className}`}>{statusConfig[bug.status].label}</span>
                      {statusDropdown === bug._id && (
                        <div className="absolute left-0 top-full mt-1 z-50 py-1 rounded-md bg-surface-2 border border-border">
                          {(["todo", "in_progress", "in_review", "complete", "closed"] as BugStatus[]).map((s) => (
                            <button key={s} onClick={(e) => { e.stopPropagation(); handleUpdateBug(bug._id, { status: s }); setStatusDropdown(null); }} className={`w-full text-left px-3 py-1.5 cursor-pointer text-xs transition-colors flex items-center gap-2 ${s === bug.status ? "bg-accent-muted text-accent font-medium" : "text-text-secondary hover:bg-surface-3/60"}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${s === "todo" ? "bg-text-muted" : s === "in_progress" ? "bg-warning" : s === "in_review" ? "bg-accent" : s === "complete" ? "bg-success" : "bg-text-muted"}`} />
                              {statusConfig[s].label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Source — inline editable */}
                  <td className="px-4 py-3">
                    <div className="relative">
                      <span onClick={(e) => { e.stopPropagation(); setSourceDropdown(sourceDropdown === bug._id ? null : bug._id); }} className={`inline-block text-xs font-medium px-2 py-0.5 rounded-md cursor-pointer ${sourceConfig[bug.source].className}`}>{sourceConfig[bug.source].label}</span>
                      {sourceDropdown === bug._id && (
                        <div className="absolute left-0 top-full mt-1 z-50 py-1 rounded-md bg-surface-2 border border-border">
                          {sourceOptions.map((s) => (
                            <button key={s} onClick={(e) => { e.stopPropagation(); handleUpdateBug(bug._id, { source: s }); setSourceDropdown(null); }} className={`w-full text-left px-3 py-1.5 cursor-pointer text-xs transition-colors flex items-center gap-2 ${s === bug.source ? "bg-accent-muted text-accent font-medium" : "text-text-secondary hover:bg-surface-3/60"}`}>
                              {sourceConfig[s].label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3"><span className="text-xs text-text-secondary">{bug.assignee?.name || "Unassigned"}</span></td>
                  <td className="px-4 py-3"><span className="text-xs text-text-muted">{new Date(bug.updatedAt).toLocaleDateString()}</span></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-0.5">
                      <button onClick={(e) => { e.stopPropagation(); setTimelineBug(bug); }} className="flex items-center justify-center w-6 h-6 cursor-pointer text-text-muted hover:text-accent transition-colors" title="Activity Log"><History size={13} /></button>
                      {isAdmin && (
                        <button onClick={(e) => { e.stopPropagation(); setDeleteBug(bug); }} className="flex items-center justify-center w-6 h-6 cursor-pointer text-text-muted hover:text-error transition-colors" title="Delete"><X size={13} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />

      {/* Bug Detail Modal */}
      <Modal open={!!selectedBug} onClose={() => { setSelectedBug(null); setRemarkText(""); }} title="Bug Details" size="wide">
        {selectedBug && (
          <div className="grid grid-cols-[1fr_300px] gap-5">
            <div className="space-y-5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="font-mono text-xs text-text-muted bg-surface-1 border border-border px-2 py-0.5 rounded-md">{selectedBug.bugKey}</span>
                {selectedBug.projectId && <span className="text-xs font-medium text-accent cursor-pointer hover:underline" onClick={() => { setSelectedBug(null); navigate(`/projects/${selectedBug.projectId!._id}/bugs`); }}>{selectedBug.projectId.name}</span>}
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-md ${priorityConfig[selectedBug.priority].className}`}>{priorityConfig[selectedBug.priority].label}</span>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-md ${statusConfig[selectedBug.status].className}`}>{statusConfig[selectedBug.status].label}</span>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-md ${sourceConfig[selectedBug.source].className}`}>{sourceConfig[selectedBug.source].label}</span>
              </div>
              <h3 className="text-base font-semibold text-text-primary leading-snug">{selectedBug.title}</h3>
              <div className="bg-surface-1 border border-border rounded-md px-4 py-3">
                <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-1.5">Description</p>
                <p className="text-sm text-text-secondary leading-relaxed">{selectedBug.description}</p>
              </div>

              {selectedBug.reproductionSteps && (
                <div className="bg-surface-1 border border-border rounded-md px-4 py-3">
                  <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-1.5">Reproduction Steps</p>
                  <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-wrap">{selectedBug.reproductionSteps}</p>
                </div>
              )}

              {selectedBug.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedBug.tags.map((t) => <span key={t} className="text-xs px-2 py-0.5 rounded-md bg-surface-1 border border-border text-text-secondary">{t}</span>)}
                </div>
              )}

              {/* Remarks */}
              <div>
                <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">Remarks ({selectedBug.remarks?.length || 0})</p>
                <div className="space-y-2 mb-3 max-h-[200px] overflow-y-auto">
                  {(selectedBug.remarks || []).map((r: any, i: number) => (
                    <div key={i} className="bg-surface-1 border border-border rounded-md px-3 py-2.5">
                      <p className="text-sm text-text-secondary leading-relaxed">{r.text}</p>
                      <div className="flex items-center gap-2 mt-1.5 text-[10px] text-text-muted">
                        <span className="font-medium text-text-secondary">{r.author?.name || "Unknown"}</span>
                        <span>·</span>
                        <span>{new Date(r.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-start gap-2">
                  <textarea value={remarkText} onChange={(e) => setRemarkText(e.target.value)} rows={2} placeholder="Add a remark..." className="flex-1 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors resize-none placeholder:text-text-muted" />
                  <button
                    disabled={!remarkText.trim() || remarkLoading}
                    onClick={async () => {
                      if (!remarkText.trim()) return;
                      setRemarkLoading(true);
                      try { const updated = await api.addBugRemark(selectedBug._id, remarkText.trim()); setSelectedBug(updated); setRemarkText(""); fetchBugs(); }
                      catch { /* silent */ }
                      finally { setRemarkLoading(false); }
                    }}
                    className="px-3 py-2 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-xs font-medium transition-colors disabled:opacity-50 shrink-0"
                  >{remarkLoading ? "..." : "Add"}</button>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-4 border-l border-border pl-5">
              <div>
                <p className="text-[10px] font-medium text-text-muted uppercase tracking-wide mb-1">Assignee</p>
                <p className="text-sm text-text-primary">{selectedBug.assignee?.name || "Unassigned"}</p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-text-muted uppercase tracking-wide mb-1">Reporter</p>
                <p className="text-sm text-text-primary">{selectedBug.reporter?.name || "—"}</p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-text-muted uppercase tracking-wide mb-1">Created</p>
                <p className="text-sm text-text-secondary">{new Date(selectedBug.createdAt).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-text-muted uppercase tracking-wide mb-1">Updated</p>
                <p className="text-sm text-text-secondary">{new Date(selectedBug.updatedAt).toLocaleString()}</p>
              </div>
              <div className="pt-3 border-t border-border">
                <button onClick={() => { setSelectedBug(null); setTimelineBug(selectedBug); }} className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer text-xs text-text-secondary border border-border hover:bg-surface-3/60 transition-colors">
                  <History size={13} /> View Activity Timeline
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Timeline */}
      <BugTimeline open={!!timelineBug} onClose={() => setTimelineBug(null)} bugId={timelineBug?._id || ""} bugKey={timelineBug?.bugKey || ""} bugTitle={timelineBug?.title || ""} />

      {/* Delete confirm */}
      <ConfirmModal open={!!deleteBug} onClose={() => setDeleteBug(null)} title="Delete Bug" message={`Delete "${deleteBug?.bugKey} — ${deleteBug?.title}"?`} confirmLabel="Delete Bug" variant="danger" loading={deleteLoading} onConfirm={handleDeleteBug} />
    </div>
  );
}
