import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import {
  Search,
  Plus,
  Mail,
  Shield,
  Code,
  TestTube,
  Eye,
  Trash2,
} from "lucide-react";
import Dropdown from "../components/ui/Dropdown";
import Modal from "../components/ui/Modal";
import Loader from "../components/ui/Loader";
import ErrorBanner from "../components/ui/ErrorBanner";
import Pagination from "../components/ui/Pagination";
import ConfirmModal from "../components/ui/ConfirmModal";
import { api, ApiError } from "../lib/api";

type Role = "admin" | "developer" | "tester";
type Status = "active" | "inactive" | "invited";
type Department = "frontend" | "backend" | "fullstack" | "devops" | "design" | "qa";

interface Member {
  _id: string;
  name: string;
  email: string;
  role: Role;
  position: Department;
  status: Status;
  createdAt: string;
  lastActive?: string;
}

const roleConfig: Record<Role, { label: string; icon: React.ReactNode; className: string }> = {
  admin: { label: "Admin", icon: <Shield size={12} />, className: "bg-error/10 text-error" },
  developer: { label: "Developer", icon: <Code size={12} />, className: "bg-accent/10 text-accent" },
  tester: { label: "Tester", icon: <TestTube size={12} />, className: "bg-warning/10 text-warning" },
};

const statusConfig: Record<Status, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-success/10 text-success" },
  inactive: { label: "Inactive", className: "bg-surface-3 text-text-muted" },
  invited: { label: "Invited", className: "bg-warning/10 text-warning" },
};

const deptConfig: Record<Department, { label: string; className: string }> = {
  frontend: { label: "Frontend", className: "bg-accent/10 text-accent" },
  backend: { label: "Backend", className: "bg-warning/10 text-warning" },
  fullstack: { label: "Fullstack", className: "bg-success/10 text-success" },
  devops: { label: "DevOps", className: "bg-surface-3 text-text-secondary" },
  design: { label: "Design", className: "bg-accent/10 text-accent" },
  qa: { label: "QA", className: "bg-warning/10 text-warning" },
};

const roleFilterOptions = [
  { value: "all", label: "All Roles" },
  { value: "admin", label: "Admin" },
  { value: "developer", label: "Developer" },
  { value: "tester", label: "Tester" },
];

const statusFilterOptions = [
  { value: "all", label: "All Status" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "invited", label: "Invited" },
];

export default function Team() {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === "admin";

  // Data
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const LIMIT = 10;

  // Filters
  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Invite
  const [inviteModal, setInviteModal] = useState(false);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("developer");
  const [inviteDept, setInviteDept] = useState("frontend");

  // Deactivate confirm
  const [deactivateTarget, setDeactivateTarget] = useState<Member | null>(null);
  const [deactivateLoading, setDeactivateLoading] = useState(false);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => { setSearchDebounced(search); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  // Fetch
  const fetchMembers = useCallback(async () => {
    try {
      setError("");
      const params: Record<string, string> = {
        page: page.toString(),
        limit: LIMIT.toString(),
      };
      if (searchDebounced) params.search = searchDebounced;
      if (roleFilter !== "all") params.role = roleFilter;
      if (statusFilter !== "all") params.status = statusFilter;

      const data = await api.getUsers(params);
      setMembers(data.items || []);
      if (data.pagination) {
        setTotal(data.pagination.total);
        setTotalPages(data.pagination.totalPages);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load members");
    } finally {
      setLoading(false);
    }
  }, [page, searchDebounced, roleFilter, statusFilter]);

  useEffect(() => { fetchMembers(); }, [fetchMembers]);

  // Actions
  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setInviteError("");
    setInviteLoading(true);
    try {
      await api.inviteUser({ name: inviteName, email: inviteEmail, role: inviteRole, position: inviteDept });
      setInviteModal(false);
      setInviteName(""); setInviteEmail(""); setInviteRole("developer"); setInviteDept("frontend");
      fetchMembers();
    } catch (err) {
      setInviteError(err instanceof ApiError ? err.message : "Failed to invite user");
    } finally {
      setInviteLoading(false);
    }
  }

  async function handleDeactivate() {
    if (!deactivateTarget) return;
    setDeactivateLoading(true);
    try {
      await api.deactivateUser(deactivateTarget._id);
      setDeactivateTarget(null);
      fetchMembers();
    } catch { /* silent */ }
    finally { setDeactivateLoading(false); }
  }

  if (loading) return <Loader fullPage text="Loading team..." />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Team</h1>
          <p className="text-sm text-text-secondary mt-0.5">{total} total members</p>
        </div>
        {isAdmin && (
          <button onClick={() => { setInviteName(""); setInviteEmail(""); setInviteRole("developer"); setInviteDept("frontend"); setInviteError(""); setInviteModal(true); }} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150">
            <Plus size={14} /> Invite Member
          </button>
        )}
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchMembers} />}

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-sm px-3 py-1.5 rounded-md bg-surface-2 border border-border text-sm focus-within:border-accent transition-colors duration-150">
          <Search size={14} className="text-text-muted shrink-0" />
          <input type="text" placeholder="Search members, emails..." value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted" />
        </div>
        <Dropdown options={roleFilterOptions} value={roleFilter} onChange={(v) => { setRoleFilter(v); setPage(1); }} />
        <Dropdown options={statusFilterOptions} value={statusFilter} onChange={(v) => { setStatusFilter(v); setPage(1); }} />
      </div>

      {/* Table */}
      <div className="rounded-md border border-border overflow-hidden">
        <table className="w-full text-sm whitespace-nowrap">
          <thead>
            <tr className="bg-surface-3/50 border-b border-border text-left">
              <th className="px-4 py-2.5 font-semibold text-text-secondary">Member</th>
              <th className="pl-3 pr-2 py-2.5 font-semibold text-text-secondary">Role</th>
              <th className="pl-3 pr-2 py-2.5 font-semibold text-text-secondary">Position</th>
              <th className="pl-3 pr-2 py-2.5 font-semibold text-text-secondary">Status</th>
              <th className="pl-3 pr-2 py-2.5 font-semibold text-text-secondary">Joined</th>
              <th className="pl-3 pr-2 py-2.5 font-semibold text-text-secondary">Last Active</th>
              <th className="pl-2 pr-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {members.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-12 text-center text-text-muted"><p>No members found.</p></td></tr>
            ) : members.map((member, i) => {
              const role = roleConfig[member.role] || roleConfig.developer;
              const status = statusConfig[member.status] || statusConfig.active;
              const dept = deptConfig[member.position] || deptConfig.fullstack;

              return (
                <tr key={member._id} onClick={() => navigate(`/profile/${member._id}`)} className={`border-b border-border hover:bg-surface-3/30 transition-colors duration-100 cursor-pointer ${i === members.length - 1 ? "border-b-0" : ""}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center text-white text-xs font-bold shrink-0 uppercase">{member.name[0]}</div>
                      <div>
                        <p className="font-medium text-text-primary">{member.name}</p>
                        <p className="text-xs text-text-muted">{member.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="pl-3 pr-2 py-3"><span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md ${role.className}`}>{role.icon} {role.label}</span></td>
                  <td className="pl-3 pr-2 py-3"><span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-md ${dept.className}`}>{dept.label}</span></td>
                  <td className="pl-3 pr-2 py-3"><span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-md ${status.className}`}>{status.label}</span></td>
                  <td className="pl-3 pr-2 py-3"><span className="text-xs text-text-muted">{new Date(member.createdAt).toLocaleDateString()}</span></td>
                  <td className="pl-3 pr-2 py-3"><span className="text-xs text-text-muted">{member.lastActive ? new Date(member.lastActive).toLocaleDateString() : "—"}</span></td>
                  <td className="pl-2 pr-3 py-3">
                    <div className="flex items-center gap-0.5">
                      <button onClick={(e) => { e.stopPropagation(); navigate(`/profile/${member._id}`); }} className="flex items-center justify-center w-6 h-6 cursor-pointer text-text-muted hover:text-accent transition-colors" title="View Profile"><Eye size={14} /></button>
                      {isAdmin && member._id !== currentUser?.id && (
                        <button onClick={(e) => { e.stopPropagation(); setDeactivateTarget(member); }} className="flex items-center justify-center w-6 h-6 cursor-pointer text-text-muted hover:text-error transition-colors" title="Deactivate"><Trash2 size={13} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />

      {/* Deactivate Confirm */}
      <ConfirmModal
        open={!!deactivateTarget}
        onClose={() => setDeactivateTarget(null)}
        title="Deactivate Member"
        message={`Are you sure you want to deactivate ${deactivateTarget?.name}? They will lose access immediately.`}
        note="Their bugs will remain assigned but they won't be able to log in. You can reactivate them later from their profile."
        confirmLabel="Deactivate"
        variant="danger"
        loading={deactivateLoading}
        onConfirm={handleDeactivate}
      />

      {/* Invite Modal */}
      <Modal open={inviteModal} onClose={() => setInviteModal(false)} title="Invite Team Member">
        <form onSubmit={handleInvite} className="space-y-4">
          {inviteError && <div className="p-3 bg-error/10 border border-error/20 rounded-md"><p className="text-xs text-error font-medium">{inviteError}</p></div>}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Full Name</label>
            <input type="text" placeholder="e.g. John Doe" value={inviteName} onChange={(e) => setInviteName(e.target.value)} required className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Email</label>
            <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm focus-within:border-accent transition-colors">
              <Mail size={13} className="text-text-muted" />
              <input type="email" placeholder="john@company.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} required className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Role</label>
              <Dropdown options={[{ value: "admin", label: "Admin" }, { value: "developer", label: "Developer" }, { value: "tester", label: "Tester" }]} value={inviteRole} onChange={setInviteRole} fullWidth />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Department</label>
              <Dropdown options={[{ value: "frontend", label: "Frontend" }, { value: "backend", label: "Backend" }, { value: "fullstack", label: "Fullstack" }, { value: "devops", label: "DevOps" }, { value: "design", label: "Design" }, { value: "qa", label: "QA" }]} value={inviteDept} onChange={setInviteDept} fullWidth />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={() => setInviteModal(false)} className="px-3 py-1.5 rounded-md cursor-pointer text-sm text-text-secondary border border-border hover:bg-surface-3/60 transition-colors duration-150">Cancel</button>
            <button disabled={inviteLoading} type="submit" className="px-3 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150 disabled:opacity-70">{inviteLoading ? "Sending..." : "Send Invite"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
