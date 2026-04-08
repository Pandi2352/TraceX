import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import {
  Search,
  Filter,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Bug,
  MessageSquare,
  Plus,
  Link2,
  Image,
  ClipboardCheck,
  X,
  Users,
  UserPlus,
  UserX,
  History,
} from "lucide-react";
import Dropdown from "../components/ui/Dropdown";
import Modal from "../components/ui/Modal";
import RichEditor from "../components/ui/RichEditor";
import Breadcrumb from "../components/ui/Breadcrumb";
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
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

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

export default function ProjectBugs() {
  const { projectId } = useParams();

  // Data
  const [bugs, setBugs] = useState<BugItem[]>([]);
  const [project, setProject] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === "admin";

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Filters
  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [statusFilter, setStatusFilter] = useState<BugStatus | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "all">("all");

  // Delete
  const [deleteBug, setDeleteBug] = useState<BugItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Timeline
  const [timelineBug, setTimelineBug] = useState<BugItem | null>(null);

  // Remark
  const [remarkText, setRemarkText] = useState("");
  const [remarkLoading, setRemarkLoading] = useState(false);

  // Inline editing
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [sourceDropdown, setSourceDropdown] = useState<string | null>(null);

  // Modals
  const [createModal, setCreateModal] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");
  const [selectedBug, setSelectedBug] = useState<BugItem | null>(null);
  const [membersModal, setMembersModal] = useState(false);

  // Create form
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formPriority, setFormPriority] = useState("P2");
  const [formSource, setFormSource] = useState("other");
  const [formAssignee, setFormAssignee] = useState("");
  const [formTags, setFormTags] = useState("");

  // Proof modal
  const [proofModal, setProofModal] = useState<string | null>(null);
  const [proofSummary, setProofSummary] = useState("");
  const [proofTesting, setProofTesting] = useState("");
  const [proofEnv, setProofEnv] = useState("");
  const [proofDesc, setProofDesc] = useState("");
  const [proofScreenshots, setProofScreenshots] = useState<string[]>([]);
  const [proofMrLinks, setProofMrLinks] = useState<string[]>([""]);

  // ── Data fetching ──
  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => { setSearchDebounced(search); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchBugs = useCallback(async () => {
    if (!projectId) return;
    try {
      setError("");
      const params: Record<string, string> = { page: page.toString(), limit: "10" };
      if (statusFilter !== "all") params.status = statusFilter;
      if (priorityFilter !== "all") params.priority = priorityFilter;
      if (searchDebounced) params.search = searchDebounced;

      const data = await api.getProjectBugs(projectId, params);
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
  }, [projectId, statusFilter, priorityFilter, searchDebounced, page]);

  const fetchProject = useCallback(async () => {
    if (!projectId) return;
    try {
      const data = await api.getProject(projectId);
      setProject(data);
    } catch { /* silent */ }
  }, [projectId]);

  const fetchMembers = useCallback(async () => {
    if (!projectId) return;
    try {
      const data = await api.getProjectMembers(projectId);
      setMembers(data);
    } catch { /* silent */ }
  }, [projectId]);

  useEffect(() => { fetchBugs(); }, [fetchBugs]);
  useEffect(() => { fetchProject(); fetchMembers(); }, [fetchProject, fetchMembers]);

  useEffect(() => {
    const h = () => { setStatusDropdown(null); setSourceDropdown(null); };
    document.addEventListener("click", h);
    return () => document.removeEventListener("click", h);
  }, []);

  // ── Actions ──
  async function handleUpdateBug(bugId: string, updates: Partial<{ status: string; source: string; priority: string; assignee: string | null }>) {
    // Optimistic update
    setBugs((prev) => prev.map((b) => b._id === bugId ? { ...b, ...updates } as any : b));
    try {
      await api.updateBug(bugId, updates);
      fetchBugs(); // Refresh to get populated data
    } catch {
      fetchBugs(); // Revert on error
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!projectId) return;
    setCreateError("");
    setCreateLoading(true);
    try {
      await api.createBug({
        projectId,
        title: formTitle,
        description: formDesc,
        priority: formPriority,
        source: formSource,
        assignee: formAssignee || undefined,
        tags: formTags ? formTags.split(",").map((t: string) => t.trim()).filter(Boolean) : undefined,
      });
      setCreateModal(false);
      setFormTitle(""); setFormDesc(""); setFormPriority("P2"); setFormSource("other"); setFormAssignee(""); setFormTags("");
      fetchBugs();
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : "Failed to create bug");
    } finally {
      setCreateLoading(false);
    }
  }

  async function handleCompleteWithProof() {
    if (!proofModal) return;
    await handleUpdateBug(proofModal, { status: "complete" });
    setProofModal(null);
  }

  async function handleDeleteBug() {
    if (!deleteBug) return;
    setDeleteLoading(true);
    try {
      await api.deleteBug(deleteBug._id);
      setDeleteBug(null);
      fetchBugs();
    } catch { /* silent */ }
    finally { setDeleteLoading(false); }
  }

  // ── Filtered + sorted (client-side on fetched data) ──
  const filtered = bugs;

  // Status counts
  const counts = {
    todo: bugs.filter((b) => b.status === "todo").length,
    in_progress: bugs.filter((b) => b.status === "in_progress").length,
    in_review: bugs.filter((b) => b.status === "in_review").length,
    complete: bugs.filter((b) => b.status === "complete").length,
    closed: bugs.filter((b) => b.status === "closed").length,
  };

  const projectName = project?.name || "Project";

  if (loading) return <Loader fullPage text="Loading bugs..." />;

  return (
    <div className="space-y-5">
      <Breadcrumb items={[
        { label: "Projects", path: "/projects" },
        { label: projectName },
      ]} />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-text-primary">{projectName} — Bugs</h1>
          <p className="text-sm text-text-secondary mt-0.5">{total} bug{total !== 1 && "s"}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setMembersModal(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer text-sm text-text-secondary border border-border hover:border-border-hover transition-colors duration-150">
            <Users size={14} /> {members.length} Members
          </button>
          <button onClick={() => setCreateModal(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150">
            <Plus size={14} /> Report Bug
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchBugs} />}

      {/* Status summary */}
      <div className="flex items-center gap-4 text-xs">
        <span className="flex items-center gap-1.5 text-text-secondary"><span className="w-2 h-2 bg-surface-4" />{counts.todo} Todo</span>
        <span className="flex items-center gap-1.5 text-warning"><span className="w-2 h-2 bg-warning" />{counts.in_progress} In Progress</span>
        <span className="flex items-center gap-1.5 text-accent"><span className="w-2 h-2 bg-accent" />{counts.in_review} In Review</span>
        <span className="flex items-center gap-1.5 text-success"><span className="w-2 h-2 bg-success" />{counts.complete} Complete</span>
        <span className="flex items-center gap-1.5 text-text-muted"><span className="w-2 h-2 bg-text-muted" />{counts.closed} Closed</span>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-sm px-3 py-1.5 rounded-md bg-surface-2 border border-border text-sm focus-within:border-accent transition-colors duration-150">
          <Search size={14} className="text-text-muted shrink-0" />
          <input type="text" placeholder="Search bugs, IDs..." value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted" />
        </div>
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
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Bug</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Priority</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Status</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Source</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Assignee</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Reporter</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Created</th>
                <th className="px-4 py-2.5 font-semibold text-text-secondary">Updated</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={10} className="px-4 py-12 text-center text-text-muted"><Bug size={28} className="mx-auto mb-2 text-text-muted/50" /><p>No bugs found.</p></td></tr>
              ) : filtered.map((bug, i) => (
                <tr
                  key={bug._id}
                  onClick={async () => {
                    try {
                      const full = await api.getBug(bug._id);
                      setSelectedBug(full);
                    } catch {
                      setSelectedBug(bug);
                    }
                  }}
                  className={`border-b border-border hover:bg-surface-3/30 transition-colors duration-100 cursor-pointer ${i === filtered.length - 1 ? "border-b-0" : ""}`}
                >
                  <td className="px-4 py-3"><span className="font-mono text-xs text-text-muted">{bug.bugKey}</span></td>
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-text-primary">{bug.title}</p>
                      <p className="text-xs text-text-muted">{bug.description.length > 80 ? bug.description.slice(0, 80) + "..." : bug.description}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3"><span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-md ${priorityConfig[bug.priority].className}`}>{priorityConfig[bug.priority].label}</span></td>

                  {/* Status — inline editable */}
                  <td className="px-4 py-3">
                    <div className="relative">
                      <span
                        onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === bug._id ? null : bug._id); }}
                        className={`inline-block text-xs font-medium px-2 py-0.5 rounded-md cursor-pointer ${statusConfig[bug.status].className}`}
                      >{statusConfig[bug.status].label}</span>
                      {statusDropdown === bug._id && (
                        <div className="absolute left-0 top-full mt-1 z-50 py-1 rounded-md bg-surface-2 border border-border">
                          {(["todo", "in_progress", "in_review", "complete", "closed"] as BugStatus[]).map((s) => (
                            <button key={s} onClick={(e) => {
                              e.stopPropagation();
                              if (s === "complete") {
                                setProofSummary(""); setProofTesting(""); setProofEnv(""); setProofDesc(""); setProofScreenshots([]); setProofMrLinks([""]);
                                setProofModal(bug._id);
                                setStatusDropdown(null);
                              } else {
                                handleUpdateBug(bug._id, { status: s });
                                setStatusDropdown(null);
                              }
                            }} className={`w-full text-left px-3 py-1.5 cursor-pointer text-xs transition-colors duration-100 flex items-center gap-2 ${s === bug.status ? "bg-accent-muted text-accent font-medium" : "text-text-secondary hover:bg-surface-3/60 hover:text-text-primary"}`}>
                              <span className={`inline-block w-1.5 h-1.5 rounded-full ${s === "todo" ? "bg-text-muted" : s === "in_progress" ? "bg-warning" : s === "in_review" ? "bg-accent" : s === "complete" ? "bg-success" : "bg-text-muted"}`} />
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
                      <span
                        onClick={(e) => { e.stopPropagation(); setSourceDropdown(sourceDropdown === bug._id ? null : bug._id); }}
                        className={`inline-block text-xs font-medium px-2 py-0.5 rounded-md cursor-pointer ${sourceConfig[bug.source].className}`}
                      >{sourceConfig[bug.source].label}</span>
                      {sourceDropdown === bug._id && (
                        <div className="absolute left-0 top-full mt-1 z-50 py-1 rounded-md bg-surface-2 border border-border">
                          {sourceOptions.map((s) => (
                            <button key={s} onClick={(e) => { e.stopPropagation(); handleUpdateBug(bug._id, { source: s }); setSourceDropdown(null); }} className={`w-full text-left px-3 py-1.5 cursor-pointer text-xs transition-colors duration-100 flex items-center gap-2 ${s === bug.source ? "bg-accent-muted text-accent font-medium" : "text-text-secondary hover:bg-surface-3/60 hover:text-text-primary"}`}>
                              {sourceConfig[s].label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3"><span className="text-xs text-text-secondary">{bug.assignee?.name || "Unassigned"}</span></td>
                  <td className="px-4 py-3"><span className="text-xs text-text-secondary">{bug.reporter?.name || "—"}</span></td>
                  <td className="px-4 py-3"><span className="text-xs text-text-muted">{new Date(bug.createdAt).toLocaleDateString()}</span></td>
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
            {/* Left — Details */}
            <div className="space-y-5">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs text-text-muted bg-surface-1 border border-border px-2 py-0.5 rounded-md">{selectedBug.bugKey}</span>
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

              {selectedBug.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedBug.tags.map((t) => <span key={t} className="text-xs px-2 py-0.5 rounded-md bg-surface-1 border border-border text-text-secondary">{t}</span>)}
                </div>
              )}

              {/* Remarks section */}
              <div>
                <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">Remarks ({(selectedBug as any).remarks?.length || 0})</p>
                <div className="space-y-2 mb-3 max-h-[200px] overflow-y-auto">
                  {((selectedBug as any).remarks || []).map((r: any, i: number) => (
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
                  <textarea
                    value={remarkText}
                    onChange={(e) => setRemarkText(e.target.value)}
                    rows={2}
                    placeholder="Add a remark..."
                    className="flex-1 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors resize-none placeholder:text-text-muted"
                  />
                  <button
                    disabled={!remarkText.trim() || remarkLoading}
                    onClick={async () => {
                      if (!remarkText.trim()) return;
                      setRemarkLoading(true);
                      try {
                        const updated = await api.addBugRemark(selectedBug._id, remarkText.trim());
                        setSelectedBug(updated);
                        setRemarkText("");
                        fetchBugs();
                      } catch { /* silent */ }
                      finally { setRemarkLoading(false); }
                    }}
                    className="px-3 py-2 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-xs font-medium transition-colors disabled:opacity-50 shrink-0"
                  >
                    {remarkLoading ? "..." : "Add"}
                  </button>
                </div>
              </div>
            </div>

            {/* Right — Meta sidebar */}
            <div className="space-y-4 border-l border-border pl-5">
              {/* Assignee — editable */}
              <div>
                <p className="text-[10px] font-medium text-text-muted uppercase tracking-wide mb-1.5">Assignee</p>
                <Dropdown
                  options={[{ value: "", label: "Unassigned" }, ...members.map((m: any) => ({ value: m._id, label: m.name }))]}
                  value={selectedBug.assignee?._id || ""}
                  onChange={async (val) => {
                    try {
                      const updated = await api.changeBugAssignee(selectedBug._id, val || null);
                      setSelectedBug(updated);
                      fetchBugs();
                    } catch { /* silent */ }
                  }}
                  fullWidth
                  searchable
                  searchPlaceholder="Search members..."
                />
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
                <button
                  onClick={() => { setSelectedBug(null); setTimelineBug(selectedBug); }}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer text-xs text-text-secondary border border-border hover:bg-surface-3/60 transition-colors"
                >
                  <History size={13} /> View Activity Timeline
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Proof Submission Modal */}
      <Modal open={!!proofModal} onClose={() => setProofModal(null)} title="Submit Proof of Completion" size="wide">
        <form onSubmit={(e) => { e.preventDefault(); handleCompleteWithProof(); }} className="space-y-4">
          <div className="bg-surface-1 border border-border rounded-md px-4 py-3 flex items-center gap-2 text-xs text-text-secondary">
            <ClipboardCheck size={14} className="text-accent shrink-0" />
            Describe your fix. Paste screenshots with Ctrl+V.
          </div>
          <div className="grid grid-cols-[1fr_320px] gap-5">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-text-secondary">Description & Evidence</label>
                <RichEditor value={proofDesc} onChange={setProofDesc} placeholder="Describe the fix, paste screenshots..." minHeight="250px" images={proofScreenshots} onImagesChange={setProofScreenshots} />
              </div>
            </div>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-text-secondary">Fix Summary</label>
                <textarea rows={3} value={proofSummary} onChange={(e) => setProofSummary(e.target.value)} placeholder="Root cause and what was changed" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors resize-none placeholder:text-text-muted" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-text-secondary">Testing Done</label>
                <textarea rows={2} value={proofTesting} onChange={(e) => setProofTesting(e.target.value)} placeholder="Unit tests, manual QA..." className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors resize-none placeholder:text-text-muted" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-text-secondary">Environment</label>
                <input type="text" value={proofEnv} onChange={(e) => setProofEnv(e.target.value)} placeholder="e.g. Staging v2.3.1" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
              </div>
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-text-secondary"><Link2 size={12} /> MR / PR Links</label>
                {proofMrLinks.map((link, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <input type="text" value={link} onChange={(e) => { const u = [...proofMrLinks]; u[i] = e.target.value; setProofMrLinks(u); }} placeholder="https://github.com/..." className="flex-1 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
                    {proofMrLinks.length > 1 && <button type="button" onClick={() => setProofMrLinks(proofMrLinks.filter((_, j) => j !== i))} className="cursor-pointer text-text-muted hover:text-error"><X size={14} /></button>}
                  </div>
                ))}
                <button type="button" onClick={() => setProofMrLinks([...proofMrLinks, ""])} className="flex items-center gap-1 text-xs text-accent cursor-pointer hover:underline"><Plus size={12} /> Add link</button>
              </div>
              {proofScreenshots.length > 0 && (
                <div className="bg-surface-1 border border-border rounded-md px-3 py-2.5 flex items-center gap-2">
                  <Image size={13} className="text-success shrink-0" />
                  <span className="text-xs text-text-secondary">{proofScreenshots.length} screenshot{proofScreenshots.length !== 1 && "s"} pasted</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-5 mt-5 border-t border-border">
            <button type="button" onClick={() => setProofModal(null)} className="px-3 py-1.5 rounded-md cursor-pointer text-sm text-text-secondary border border-border hover:bg-surface-3/60 transition-colors duration-150">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded-md cursor-pointer bg-success hover:bg-success/90 text-white text-sm font-medium transition-colors duration-150">Mark as Complete</button>
          </div>
        </form>
      </Modal>

      {/* Create Bug Modal */}
      <Modal open={createModal} onClose={() => { setCreateModal(false); setCreateError(""); }} title="Report Bug">
        <form onSubmit={handleCreate} className="space-y-4">
          {createError && <div className="p-3 bg-error/10 border border-error/20 rounded-md"><p className="text-xs text-error font-medium">{createError}</p></div>}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Title</label>
            <input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} required type="text" placeholder="Short description of the bug" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Description</label>
            <textarea value={formDesc} onChange={(e) => setFormDesc(e.target.value)} required rows={3} placeholder="Steps to reproduce, expected vs actual" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors resize-none placeholder:text-text-muted" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Priority</label>
              <Dropdown options={[{ value: "P0", label: "P0 — Critical" }, { value: "P1", label: "P1 — High" }, { value: "P2", label: "P2 — Medium" }, { value: "P3", label: "P3 — Low" }]} value={formPriority} onChange={setFormPriority} fullWidth />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Source</label>
              <Dropdown options={sourceOptions.map((s) => ({ value: s, label: sourceConfig[s].label }))} value={formSource} onChange={setFormSource} fullWidth />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Assignee</label>
              <Dropdown options={[{ value: "", label: "Unassigned" }, ...members.map((m: any) => ({ value: m._id, label: m.name }))]} value={formAssignee} onChange={setFormAssignee} fullWidth />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Tags (comma separated)</label>
            <input value={formTags} onChange={(e) => setFormTags(e.target.value)} type="text" placeholder="e.g. regression, auth, urgent" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={() => { setCreateModal(false); setCreateError(""); }} className="px-3 py-1.5 rounded-md cursor-pointer text-sm text-text-secondary border border-border hover:bg-surface-3/60 transition-colors duration-150">Cancel</button>
            <button disabled={createLoading} type="submit" className="px-3 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150 disabled:opacity-70">{createLoading ? "Creating..." : "Submit Bug"}</button>
          </div>
        </form>
      </Modal>

      {/* Members Modal */}
      <Modal open={membersModal} onClose={() => setMembersModal(false)} title={`Project Members (${members.length})`}>
        <div className="space-y-1">
          {members.length === 0 ? (
            <p className="text-xs text-text-muted py-4 text-center">No members assigned.</p>
          ) : members.map((m: any) => (
            <div key={m._id} className="flex items-center justify-between px-3 py-2.5 rounded-md bg-surface-1 border border-border">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center text-white text-[10px] font-bold shrink-0 uppercase">{m.name?.[0]}</div>
                <div>
                  <p className="text-sm text-text-primary font-medium">{m.name}</p>
                  <p className="text-[10px] text-text-muted">{m.role} · {m.email}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Modal>

      {/* Bug Activity Timeline */}
      <BugTimeline
        open={!!timelineBug}
        onClose={() => setTimelineBug(null)}
        bugId={timelineBug?._id || ""}
        bugKey={timelineBug?.bugKey || ""}
        bugTitle={timelineBug?.title || ""}
      />

      {/* Delete Bug Confirm */}
      <ConfirmModal
        open={!!deleteBug}
        onClose={() => setDeleteBug(null)}
        title="Delete Bug"
        message={`Delete "${deleteBug?.bugKey} — ${deleteBug?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Bug"
        variant="danger"
        loading={deleteLoading}
        onConfirm={handleDeleteBug}
      />
    </div>
  );
}
