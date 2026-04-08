import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import {
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  FolderKanban,
  Users,
  BarChart3,
  Pencil,
  Trash2,
  Bug,
  UserPlus,
  UserX,
} from "lucide-react";
import Dropdown from "../components/ui/Dropdown";
import Modal from "../components/ui/Modal";
import Loader from "../components/ui/Loader";
import EmptyState from "../components/ui/EmptyState";
import ErrorBanner from "../components/ui/ErrorBanner";
import Pagination from "../components/ui/Pagination";
import ConfirmModal from "../components/ui/ConfirmModal";
import { api, ApiError } from "../lib/api";

type Status = "active" | "archived" | "on_hold";
type SortField = "name" | "status" | "updatedAt" | "createdAt";
type SortDir = "asc" | "desc";

interface Project {
  _id: string;
  name: string;
  key: string;
  description: string;
  color: string;
  status: Status;
  lead?: { _id: string; name: string };
  startDate?: string;
  endDate?: string;
  tags: string[];
  membersCount: number;
  bugsCount: number;
  createdBy?: { name: string };
  createdAt: string;
  updatedAt: string;
}

const PROJECT_COLORS = ["#1E5185", "#2A9D8F", "#E07850", "#D88B07", "#1B9C4F", "#8B5CF6", "#EC4899", "#64748B"];

interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

const statusOptions = [
  { value: "all" as const, label: "All Status" },
  { value: "active" as const, label: "Active" },
  { value: "on_hold" as const, label: "On Hold" },
  { value: "archived" as const, label: "Archived" },
];

export default function Projects() {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === "admin";

  // Data
  const [projects, setProjects] = useState<Project[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters (server-side)
  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");
  const [sortField, setSortField] = useState<SortField>("updatedAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(1);

  // Create modal
  const [createModal, setCreateModal] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");
  const [formName, setFormName] = useState("");
  const [formKey, setFormKey] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formColor, setFormColor] = useState(PROJECT_COLORS[0]);
  const [formLead, setFormLead] = useState("");
  const [formStartDate, setFormStartDate] = useState("");
  const [formEndDate, setFormEndDate] = useState("");
  const [formTags, setFormTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");

  // Edit modal
  const [editModal, setEditModal] = useState<Project | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editStatus, setEditStatus] = useState("");
  const [editColor, setEditColor] = useState("");
  const [editLead, setEditLead] = useState("");
  const [editStartDate, setEditStartDate] = useState("");
  const [editEndDate, setEditEndDate] = useState("");
  const [editTags, setEditTags] = useState<string[]>([]);
  const [editNewTag, setEditNewTag] = useState("");

  // Assign members modal
  const [assignModal, setAssignModal] = useState<string | null>(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [projectMembers, setProjectMembers] = useState<any[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);

  // Delete confirm
  const [deleteModal, setDeleteModal] = useState<Project | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── Debounce search ──
  useEffect(() => {
    const t = setTimeout(() => setSearchDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  // ── Fetch projects ──
  const fetchProjects = useCallback(async () => {
    try {
      setError("");
      const params: Record<string, string> = {
        sort: sortField,
        order: sortDir,
        page: page.toString(),
        limit: "10",
      };
      if (searchDebounced) params.search = searchDebounced;
      if (statusFilter !== "all") params.status = statusFilter;

      const data = await api.getProjects(params);
      setProjects(data.items || data);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load projects");
    } finally {
      setLoading(false);
    }
  }, [searchDebounced, statusFilter, sortField, sortDir, page]);

  const fetchUsers = useCallback(async () => {
    try {
      const data = await api.getUsers({ limit: "100" });
      setAllUsers(data.items || data);
    } catch { /* silent */ }
  }, []);

  const fetchMembers = useCallback(async (projectId: string) => {
    setMembersLoading(true);
    try {
      const data = await api.getProjectMembers(projectId);
      setProjectMembers(data);
    } catch { setProjectMembers([]); }
    finally { setMembersLoading(false); }
  }, []);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);
  useEffect(() => { fetchUsers(); }, [fetchUsers]);
  useEffect(() => { if (assignModal) fetchMembers(assignModal); }, [assignModal, fetchMembers]);

  // ── Sort ──
  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("desc");
    }
    setPage(1);
  }

  function SortIcon({ field }: { field: SortField }) {
    if (sortField !== field) return <ArrowUpDown size={13} className="text-text-muted" />;
    return sortDir === "asc" ? <ArrowUp size={13} className="text-accent" /> : <ArrowDown size={13} className="text-accent" />;
  }

  // ── Actions ──
  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreateError("");
    setCreateLoading(true);
    try {
      await api.createProject({
        name: formName, key: formKey.toUpperCase(), description: formDesc, color: formColor,
        lead: formLead || undefined, startDate: formStartDate || undefined, endDate: formEndDate || undefined,
        tags: formTags.length > 0 ? formTags : undefined,
      });
      setCreateModal(false);
      setFormName(""); setFormKey(""); setFormDesc(""); setFormColor(PROJECT_COLORS[0]);
      setFormLead(""); setFormStartDate(""); setFormEndDate(""); setFormTags([]); setNewTag("");
      fetchProjects();
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : "Failed to create project");
    } finally { setCreateLoading(false); }
  }

  function openEdit(project: Project) {
    setEditName(project.name);
    setEditDesc(project.description || "");
    setEditStatus(project.status);
    setEditColor(project.color || PROJECT_COLORS[0]);
    setEditLead(project.lead?._id || "");
    setEditStartDate(project.startDate ? project.startDate.split("T")[0] : "");
    setEditEndDate(project.endDate ? project.endDate.split("T")[0] : "");
    setEditTags(project.tags || []);
    setEditNewTag("");
    setEditError("");
    setEditModal(project);
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editModal) return;
    setEditError("");
    setEditLoading(true);
    try {
      await api.updateProject(editModal._id, {
        name: editName, description: editDesc, status: editStatus, color: editColor,
        lead: editLead || null, startDate: editStartDate || null, endDate: editEndDate || null, tags: editTags,
      });
      setEditModal(null);
      fetchProjects();
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : "Failed to update project");
    } finally { setEditLoading(false); }
  }

  async function handleDelete() {
    if (!deleteModal) return;
    setDeleteLoading(true);
    try {
      await api.deleteProject(deleteModal._id);
      setDeleteModal(null);
      fetchProjects();
    } catch { /* silent */ }
    finally { setDeleteLoading(false); }
  }

  async function handleAddMember(userId: string) {
    if (!assignModal) return;
    try { await api.assignProjectMember(assignModal, userId); fetchMembers(assignModal); fetchProjects(); } catch { /* silent */ }
  }

  async function handleRemoveMember(userId: string) {
    if (!assignModal) return;
    try { await api.removeProjectMember(assignModal, userId); fetchMembers(assignModal); fetchProjects(); } catch { /* silent */ }
  }

  // ── Assign modal helpers ──
  const assignedIds = new Set(projectMembers.map((m: any) => m._id));
  const mq = memberSearch.toLowerCase();
  const filteredAssigned = projectMembers.filter((u: any) => !mq || u.name?.toLowerCase().includes(mq));
  const filteredAvailable = allUsers.filter((u: any) => !assignedIds.has(u._id) && (!mq || u.name?.toLowerCase().includes(mq) || u.role?.toLowerCase().includes(mq)));

  if (loading) return <Loader fullPage text="Loading projects..." />;

  const totalBugs = projects.reduce((s, p) => s + p.bugsCount, 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Projects</h1>
          <p className="text-sm text-text-secondary mt-1">
            {pagination?.total || projects.length} project{(pagination?.total || projects.length) !== 1 && "s"} · {totalBugs} total bugs
          </p>
        </div>
        <button onClick={() => setCreateModal(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150">
          <Plus size={14} /> New Project
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchProjects} />}

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-sm px-3 py-1.5 rounded-md bg-surface-2 border border-border text-sm focus-within:border-accent transition-colors duration-150">
          <Search size={14} className="text-text-muted shrink-0" />
          <input type="text" placeholder="Search projects, keys..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted" />
        </div>
        <Dropdown options={statusOptions} value={statusFilter} onChange={(v) => { setStatusFilter(v); setPage(1); }} icon={<Filter size={13} className="text-text-muted" />} />
      </div>

      {/* Table */}
      {projects.length === 0 && !error && !searchDebounced && statusFilter === "all" ? (
        <EmptyState icon={<FolderKanban size={36} />} title="No projects yet" description="Create your first project to start tracking bugs." action={
          <button onClick={() => setCreateModal(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors"><Plus size={14} /> New Project</button>
        } />
      ) : (
        <div className="rounded-md border border-border overflow-hidden overflow-x-auto">
          <table className="text-sm border-collapse" style={{ width: "max-content", minWidth: "100%" }}>
            <thead>
              <tr className="bg-surface-3/50 border-b border-border text-left whitespace-nowrap">
                <th className="px-4 py-2.5 font-semibold text-text-secondary">
                  <button onClick={() => handleSort("name")} className="flex items-center gap-1.5 cursor-pointer hover:text-text-primary transition-colors">Project <SortIcon field="name" /></button>
                </th>
                <th className="pl-3 pr-2 py-2.5 font-semibold text-text-secondary">Lead</th>
                <th className="pl-3 pr-2 py-2.5 font-semibold text-text-secondary"><Users size={14} /></th>
                <th className="pl-3 pr-2 py-2.5 font-semibold text-text-secondary">Bugs</th>
                <th className="pl-3 pr-2 py-2.5 font-semibold text-text-secondary">
                  <button onClick={() => handleSort("updatedAt")} className="flex items-center gap-1.5 cursor-pointer hover:text-text-primary transition-colors">Updated <SortIcon field="updatedAt" /></button>
                </th>
                <th className="pl-3 pr-2 py-2.5 font-semibold text-text-secondary">
                  <button onClick={() => handleSort("createdAt")} className="flex items-center gap-1.5 cursor-pointer hover:text-text-primary transition-colors">Created <SortIcon field="createdAt" /></button>
                </th>
                <th className="pl-3 pr-2 py-2.5 font-semibold text-text-secondary">Status</th>
                <th className="pl-2 pr-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {projects.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-text-muted"><FolderKanban size={28} className="mx-auto mb-2 text-text-muted/50" /><p>No projects match your filters.</p></td></tr>
              ) : projects.map((project, i) => {
                return (
                  <tr key={project._id} onClick={() => navigate(`/projects/${project._id}/bugs`)} className={`border-b border-border hover:bg-surface-3/30 transition-colors duration-100 cursor-pointer whitespace-nowrap ${i === projects.length - 1 ? "border-b-0" : ""}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0" style={{ backgroundColor: project.color + "1A" }}><FolderKanban size={14} style={{ color: project.color }} /></div>
                        <div>
                          <p className="font-medium text-text-primary">{project.name} <span className="text-text-muted text-xs font-normal">({project.key})</span></p>
                          <p className="text-xs text-text-muted">{project.description ? (project.description.length > 50 ? project.description.slice(0, 50) + "..." : project.description) : ""}</p>
                        </div>
                      </div>
                    </td>
                    <td className="pl-3 pr-2 py-3"><span className="text-xs text-text-secondary">{project.lead?.name || "—"}</span></td>
                    <td className="pl-3 pr-2 py-3"><span className="text-xs text-text-secondary">{project.membersCount}</span></td>
                    <td className="pl-3 pr-2 py-3"><span className="text-xs text-text-secondary tabular-nums">{project.bugsCount}</span></td>
                    <td className="pl-3 pr-2 py-3"><span className="text-xs text-text-muted">{new Date(project.updatedAt).toLocaleDateString()}</span></td>
                    <td className="pl-3 pr-2 py-3"><span className="text-xs text-text-muted">{new Date(project.createdAt).toLocaleDateString()}</span></td>
                    <td className="pl-3 pr-2 py-3">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const newStatus = project.status === "active" ? "archived" : "active";
                          api.updateProject(project._id, { status: newStatus }).then(() => fetchProjects());
                        }}
                        className="cursor-pointer"
                        title={project.status === "active" ? "Click to archive" : "Click to activate"}
                      >
                        <div className={`relative w-8 h-[18px] rounded-full transition-colors duration-200 ${project.status === "active" ? "bg-success" : "bg-surface-4"}`}>
                          <span className={`absolute top-[2px] left-[2px] w-[14px] h-[14px] bg-white rounded-full transition-transform duration-200 ${project.status === "active" ? "translate-x-[14px]" : ""}`} />
                        </div>
                      </button>
                    </td>
                    <td className="pl-2 pr-3 py-3">
                      <div className="flex items-center">
                        <button onClick={(e) => { e.stopPropagation(); navigate(`/projects/${project._id}/bugs`); }} className="flex items-center justify-center w-6 h-6 cursor-pointer text-text-muted hover:text-accent transition-colors" title="View Bugs"><Bug size={13} /></button>
                        <button onClick={(e) => { e.stopPropagation(); setAssignModal(project._id); }} className="flex items-center justify-center w-6 h-6 cursor-pointer text-text-muted hover:text-accent transition-colors" title="Members"><UserPlus size={13} /></button>
                        <button onClick={(e) => { e.stopPropagation(); navigate(`/projects/${project._id}/analytics`); }} className="flex items-center justify-center w-6 h-6 cursor-pointer text-text-muted hover:text-accent transition-colors" title="Analytics"><BarChart3 size={13} /></button>
                        <button onClick={(e) => { e.stopPropagation(); openEdit(project); }} className="flex items-center justify-center w-6 h-6 cursor-pointer text-text-muted hover:text-accent transition-colors" title="Edit"><Pencil size={13} /></button>
                        {isAdmin && (
                          <button onClick={(e) => { e.stopPropagation(); setDeleteModal(project); }} className="flex items-center justify-center w-6 h-6 cursor-pointer text-text-muted hover:text-error transition-colors" title="Delete"><Trash2 size={13} /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {pagination && <Pagination page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} onPageChange={setPage} />}

      {/* Assign Members Modal */}
      <Modal open={!!assignModal} onClose={() => { setAssignModal(null); setMemberSearch(""); setProjectMembers([]); }} title={`Assign Members — ${projects.find((p) => p._id === assignModal)?.name || ""}`} size="wide">
        {assignModal && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm focus-within:border-accent transition-colors">
              <Search size={14} className="text-text-muted shrink-0" />
              <input type="text" placeholder="Search members..." value={memberSearch} onChange={(e) => setMemberSearch(e.target.value)} className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted" />
            </div>
            {membersLoading ? <Loader text="Loading members..." /> : (
              <div className="grid grid-cols-2 gap-4 min-h-[400px]">
                <div className="flex flex-col">
                  <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-2">Assigned ({projectMembers.length})</p>
                  <div className="flex-1 overflow-y-auto border border-border rounded-md bg-white">
                    {filteredAssigned.length === 0 ? <div className="flex items-center justify-center h-full"><p className="text-xs text-text-muted">{mq ? "No matches" : "No members"}</p></div> : (
                      <div className="divide-y divide-border">{filteredAssigned.map((u: any) => (
                        <div key={u._id} className="flex items-center justify-between px-4 py-3 hover:bg-surface-3/30 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-md bg-accent flex items-center justify-center text-white text-xs font-bold shrink-0 uppercase">{u.name?.[0]}</div>
                            <div><p className="text-sm text-text-primary font-medium">{u.name}</p><p className="text-[10px] text-text-muted">{u.role} · {u.email}</p></div>
                          </div>
                          <button onClick={() => handleRemoveMember(u._id)} className="flex items-center gap-1 px-2 py-1 rounded-md cursor-pointer text-[10px] font-medium text-error border border-error/20 hover:bg-error/5 transition-colors"><UserX size={11} /> Remove</button>
                        </div>
                      ))}</div>
                    )}
                  </div>
                </div>
                <div className="flex flex-col">
                  <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-2">Available ({filteredAvailable.length})</p>
                  <div className="flex-1 overflow-y-auto border border-border rounded-md bg-white">
                    {filteredAvailable.length === 0 ? <div className="flex items-center justify-center h-full"><p className="text-xs text-text-muted">{mq ? "No matches" : "All assigned"}</p></div> : (
                      <div className="divide-y divide-border">{filteredAvailable.map((u: any) => (
                        <div key={u._id} className="flex items-center justify-between px-4 py-3 hover:bg-surface-3/30 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-md bg-surface-3 flex items-center justify-center text-text-muted text-xs font-bold shrink-0 uppercase">{u.name?.[0]}</div>
                            <div><p className="text-sm text-text-secondary">{u.name}</p><p className="text-[10px] text-text-muted">{u.role} · {u.email}</p></div>
                          </div>
                          <button onClick={() => handleAddMember(u._id)} className="flex items-center gap-1 px-2 py-1 rounded-md cursor-pointer text-[10px] font-medium text-accent border border-accent/20 hover:bg-accent-muted transition-colors"><UserPlus size={11} /> Add</button>
                        </div>
                      ))}</div>
                    )}
                  </div>
                </div>
              </div>
            )}
            <div className="flex items-center justify-between pt-3 border-t border-border">
              <p className="text-xs text-text-muted">{projectMembers.length} assigned</p>
              <button onClick={() => { setAssignModal(null); setMemberSearch(""); }} className="px-4 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150">Done</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Create Project Modal */}
      <Modal open={createModal} onClose={() => { setCreateModal(false); setCreateError(""); }} title="New Project">
        <form onSubmit={handleCreate} className="space-y-4">
          {createError && <div className="p-3 bg-error/10 border border-error/20 rounded-md"><p className="text-xs text-error font-medium">{createError}</p></div>}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Project Name</label>
              <input value={formName} onChange={(e) => setFormName(e.target.value)} required type="text" placeholder="e.g. TraceX Core" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Key</label>
              <input value={formKey} onChange={(e) => setFormKey(e.target.value.toUpperCase())} required maxLength={10} type="text" placeholder="TRX" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted uppercase" />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Description</label>
            <textarea value={formDesc} onChange={(e) => setFormDesc(e.target.value)} rows={2} placeholder="What is this project about?" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors resize-none placeholder:text-text-muted" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Lead</label>
              <Dropdown options={[{ value: "", label: "Select lead..." }, ...allUsers.map((u: any) => ({ value: u._id, label: u.name }))]} value={formLead} onChange={setFormLead} fullWidth searchable searchPlaceholder="Search members..." />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Color</label>
              <div className="flex items-center gap-1.5">
                {PROJECT_COLORS.map((c) => (
                  <button key={c} type="button" onClick={() => setFormColor(c)} className={`w-7 h-7 rounded-md cursor-pointer border-2 transition-colors ${formColor === c ? "border-text-primary" : "border-transparent"}`} style={{ backgroundColor: c }} />
                ))}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Start Date</label>
              <input value={formStartDate} onChange={(e) => setFormStartDate(e.target.value)} type="date" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors" />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">End Date</label>
              <input value={formEndDate} onChange={(e) => setFormEndDate(e.target.value)} type="date" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors" />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Tags</label>
            {formTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-1.5">
                {formTags.map((t) => (
                  <span key={t} className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md bg-surface-1 border border-border text-text-secondary">
                    {t} <button type="button" onClick={() => setFormTags(formTags.filter((x) => x !== t))} className="cursor-pointer text-text-muted hover:text-error"><span className="text-[10px]">×</span></button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2">
              <input value={newTag} onChange={(e) => setNewTag(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && newTag.trim()) { e.preventDefault(); if (!formTags.includes(newTag.trim())) setFormTags([...formTags, newTag.trim()]); setNewTag(""); }}} type="text" placeholder="Type tag and press Enter" className="flex-1 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={() => { setCreateModal(false); setCreateError(""); }} className="px-3 py-1.5 rounded-md cursor-pointer text-sm text-text-secondary border border-border hover:bg-surface-3/60 transition-colors duration-150">Cancel</button>
            <button disabled={createLoading} type="submit" className="px-3 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150 disabled:opacity-70">{createLoading ? "Creating..." : "Create Project"}</button>
          </div>
        </form>
      </Modal>

      {/* Edit Project Modal */}
      <Modal open={!!editModal} onClose={() => setEditModal(null)} title={`Edit — ${editModal?.name || ""}`}>
        <form onSubmit={handleEdit} className="space-y-4">
          {editError && <div className="p-3 bg-error/10 border border-error/20 rounded-md"><p className="text-xs text-error font-medium">{editError}</p></div>}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Project Name</label>
            <input value={editName} onChange={(e) => setEditName(e.target.value)} required type="text" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors" />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Description</label>
            <textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} rows={2} className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Status</label>
              <Dropdown options={[{ value: "active", label: "Active" }, { value: "on_hold", label: "On Hold" }, { value: "archived", label: "Archived" }]} value={editStatus} onChange={setEditStatus} fullWidth />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Lead</label>
              <Dropdown options={[{ value: "", label: "No lead" }, ...allUsers.map((u: any) => ({ value: u._id, label: u.name }))]} value={editLead} onChange={setEditLead} fullWidth searchable searchPlaceholder="Search members..." />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Color</label>
            <div className="flex items-center gap-1.5">
              {PROJECT_COLORS.map((c) => (
                <button key={c} type="button" onClick={() => setEditColor(c)} className={`w-7 h-7 rounded-md cursor-pointer border-2 transition-colors ${editColor === c ? "border-text-primary" : "border-transparent"}`} style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Start Date</label>
              <input value={editStartDate} onChange={(e) => setEditStartDate(e.target.value)} type="date" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors" />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">End Date</label>
              <input value={editEndDate} onChange={(e) => setEditEndDate(e.target.value)} type="date" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors" />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Tags</label>
            {editTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-1.5">
                {editTags.map((t) => (
                  <span key={t} className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md bg-surface-1 border border-border text-text-secondary">
                    {t} <button type="button" onClick={() => setEditTags(editTags.filter((x) => x !== t))} className="cursor-pointer text-text-muted hover:text-error"><span className="text-[10px]">×</span></button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2">
              <input value={editNewTag} onChange={(e) => setEditNewTag(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && editNewTag.trim()) { e.preventDefault(); if (!editTags.includes(editNewTag.trim())) setEditTags([...editTags, editNewTag.trim()]); setEditNewTag(""); }}} type="text" placeholder="Type tag and press Enter" className="flex-1 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditModal(null)} className="px-3 py-1.5 rounded-md cursor-pointer text-sm text-text-secondary border border-border hover:bg-surface-3/60 transition-colors duration-150">Cancel</button>
            <button disabled={editLoading} type="submit" className="px-3 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150 disabled:opacity-70">{editLoading ? "Saving..." : "Save Changes"}</button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmModal
        open={!!deleteModal}
        onClose={() => setDeleteModal(null)}
        title="Delete Project"
        message={`Are you sure you want to delete "${deleteModal?.name}"? This will permanently remove all bugs and member assignments.`}
        note="This action cannot be undone."
        confirmLabel="Delete Project"
        variant="danger"
        loading={deleteLoading}
        onConfirm={handleDelete}
      />
    </div>
  );
}
