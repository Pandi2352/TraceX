import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Mail,
  MapPin,
  Calendar,
  Clock,
  Shield,
  Code,
  Bug,
  CheckCircle2,
  FolderKanban,
  ExternalLink,
  Globe,
  TrendingUp,
  GitBranch,
  Link2,
  AlertTriangle,
  UserX,
} from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import Loader from "../components/ui/Loader";
import ConfirmModal from "../components/ui/ConfirmModal";
import ErrorBanner from "../components/ui/ErrorBanner";
import Breadcrumb from "../components/ui/Breadcrumb";

const roleColors: Record<string, string> = {
  admin: "bg-accent/10 text-accent",
  developer: "bg-accent/10 text-accent",
  tester: "bg-warning/10 text-warning",
};

const positionColors: Record<string, string> = {
  frontend: "bg-accent/10 text-accent",
  backend: "bg-warning/10 text-warning",
  fullstack: "bg-success/10 text-success",
  devops: "bg-surface-3 text-text-secondary",
  design: "bg-accent/10 text-accent",
  qa: "bg-warning/10 text-warning",
};

export default function UserProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === "admin";
  const [confirmModal, setConfirmModal] = useState<"deactivate" | "activate" | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchProfile = useCallback(async () => {
    if (!userId) return;
    try {
      setError("");
      const data = await api.getUserProfile(userId);
      setProfile(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load profile");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  if (loading) return <Loader fullPage text="Loading profile..." />;
  if (error) return <div className="py-12"><ErrorBanner message={error} onRetry={fetchProfile} /></div>;
  if (!profile) return null;

  const u = profile.user;
  const stats = profile.stats;
  const projects = profile.projects || [];

  return (
    <div className="space-y-6">
      <Breadcrumb items={[
        { label: "Team", path: "/team" },
        { label: u.name },
      ]} />

      {/* Header card */}
      <div className="rounded-md bg-surface-2 border border-border overflow-hidden">
        <div className="px-6 pt-6 pb-6">
          <div className="flex items-start gap-5">
            <div className="w-14 h-14 rounded-md bg-accent flex items-center justify-center text-white text-lg font-bold shrink-0 uppercase">
              {u.name?.[0]}
            </div>
            <div>
              <h1 className="text-xl font-bold text-text-primary">{u.name}</h1>
              <div className="flex items-center gap-2 mt-1">
                <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md ${roleColors[u.role] || "bg-surface-3 text-text-secondary"}`}>
                  <Shield size={11} /> {u.role}
                </span>
                <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md ${positionColors[u.position] || "bg-surface-3 text-text-secondary"}`}>
                  <Code size={11} /> {u.position}
                </span>
              </div>
            </div>
          </div>

          {u.bio && <p className="text-sm text-text-secondary mt-4 leading-relaxed">{u.bio}</p>}

          <div className="flex items-center gap-5 mt-4 text-xs text-text-muted flex-wrap">
            <span className="flex items-center gap-1.5"><Mail size={12} /> {u.email}</span>
            {u.location && <span className="flex items-center gap-1.5"><MapPin size={12} /> {u.location}</span>}
            {u.timezone && <span className="flex items-center gap-1.5"><Clock size={12} /> {u.timezone}</span>}
            <span className="flex items-center gap-1.5"><Calendar size={12} /> Joined {new Date(u.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</span>
            {u.lastActive && <span className="flex items-center gap-1.5"><Clock size={12} /> Last active {new Date(u.lastActive).toLocaleDateString()}</span>}
          </div>

          {(u.links?.github || u.links?.linkedin || u.links?.website) && (
            <div className="flex items-center gap-4 mt-3">
              {u.links.github && (
                <a href={`https://${u.links.github}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs text-text-muted hover:text-accent cursor-pointer transition-colors">
                  <GitBranch size={13} /> {u.links.github}
                </a>
              )}
              {u.links.linkedin && (
                <a href={`https://${u.links.linkedin}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs text-text-muted hover:text-accent cursor-pointer transition-colors">
                  <Link2 size={13} /> {u.links.linkedin}
                </a>
              )}
              {u.links.website && (
                <a href={`https://${u.links.website}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs text-text-muted hover:text-accent cursor-pointer transition-colors">
                  <Globe size={13} /> {u.links.website}
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-5 gap-3">
        {[
          { label: "Projects", value: stats.projects, icon: <FolderKanban size={14} />, color: "text-accent" },
          { label: "Assigned", value: stats.bugsAssigned, icon: <Bug size={14} />, color: "text-warning" },
          { label: "Resolved", value: stats.bugsResolved, icon: <CheckCircle2 size={14} />, color: "text-success" },
          { label: "Reported", value: stats.bugsReported, icon: <Bug size={14} />, color: "text-text-secondary" },
          { label: "Completion", value: `${stats.completionRate}%`, icon: <TrendingUp size={14} />, color: "text-success" },
        ].map((s) => (
          <div key={s.label} className="rounded-md bg-surface-2 border border-border p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-text-muted">{s.icon}</span>
              <span className="text-[10px] font-medium text-text-muted uppercase tracking-wide">{s.label}</span>
            </div>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Projects */}
        <div className="col-span-1 rounded-md bg-surface-2 border border-border">
          <div className="px-5 py-4 border-b border-border">
            <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide">Projects ({projects.length})</h3>
          </div>
          {projects.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-text-muted">No projects assigned</div>
          ) : (
            <div className="divide-y divide-border">
              {projects.map((p: any) => (
                <div
                  key={p._id}
                  onClick={() => navigate(`/projects/${p._id}/bugs`)}
                  className="px-5 py-3 flex items-center justify-between hover:bg-surface-3/30 transition-colors cursor-pointer"
                >
                  <div>
                    <p className="text-sm text-text-primary font-medium">{p.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-text-muted font-mono">{p.key}</span>
                      <span className="text-[10px] text-text-muted">{p.bugsCount} bugs</span>
                    </div>
                  </div>
                  <ExternalLink size={12} className="text-text-muted" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Skills */}
        <div className="col-span-2">
          <div className="rounded-md bg-surface-2 border border-border">
            <div className="px-5 py-4 border-b border-border">
              <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide">Skills & Technologies</h3>
            </div>
            <div className="px-5 py-4">
              {u.skills && u.skills.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {u.skills.map((skill: string) => (
                    <span key={skill} className="text-xs px-2.5 py-1 rounded-md bg-surface-1 border border-border text-text-secondary font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-text-muted">No skills listed</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Admin actions — not for own profile */}
      {isAdmin && userId !== currentUser?.id && (
        <div className={`rounded-md border ${u.status === "inactive" ? "border-border bg-surface-1" : "border-error/20 bg-error/5"}`}>
          <div className={`px-5 py-4 border-b ${u.status === "inactive" ? "border-border" : "border-error/20"}`}>
            <div className="flex items-center gap-2">
              <AlertTriangle size={14} className={u.status === "inactive" ? "text-text-muted" : "text-error"} />
              <h3 className={`text-sm font-semibold ${u.status === "inactive" ? "text-text-secondary" : "text-error"}`}>
                {u.status === "inactive" ? "Account Deactivated" : "Danger Zone"}
              </h3>
            </div>
          </div>
          <div className="px-5 py-4">
            {u.status === "inactive" ? (
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-text-primary font-medium">Reactivate this member</p>
                  <p className="text-xs text-text-muted mt-0.5">
                    {u.name} is currently deactivated and cannot access TraceX. Reactivating will restore their login access and project assignments.
                  </p>
                </div>
                <button
                  onClick={() => setConfirmModal("activate")}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer text-sm font-medium text-success border border-success/30 hover:bg-success/10 transition-colors duration-150 shrink-0"
                >
                  Reactivate
                </button>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-text-primary font-medium">Deactivate this member</p>
                  <p className="text-xs text-text-muted mt-0.5">
                    This will prevent {u.name} from logging in. Their bugs will remain assigned but they won't be able to update anything. This can be reversed later.
                  </p>
                </div>
                <button
                  onClick={() => setConfirmModal("deactivate")}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer text-sm font-medium text-error border border-error/30 hover:bg-error/10 transition-colors duration-150 shrink-0"
                >
                  <UserX size={13} /> Deactivate
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Deactivate confirmation */}
      <ConfirmModal
        open={confirmModal === "deactivate"}
        onClose={() => setConfirmModal(null)}
        title="Deactivate Member"
        message={`Are you sure you want to deactivate ${u.name}? They will lose access to TraceX immediately.`}
        note="Their bugs will remain assigned but they won't be able to log in or make any updates. You can reactivate them later."
        confirmLabel="Deactivate"
        variant="danger"
        loading={actionLoading}
        onConfirm={async () => {
          setActionLoading(true);
          try {
            await api.deactivateUser(userId!);
            setConfirmModal(null);
            fetchProfile();
          } catch { /* silent */ }
          finally { setActionLoading(false); }
        }}
      />

      {/* Activate confirmation */}
      <ConfirmModal
        open={confirmModal === "activate"}
        onClose={() => setConfirmModal(null)}
        title="Reactivate Member"
        message={`Reactivate ${u.name}? They will be able to log in and access their assigned projects again.`}
        note="All previous project assignments and bug history will be preserved."
        confirmLabel="Reactivate"
        variant="default"
        loading={actionLoading}
        onConfirm={async () => {
          setActionLoading(true);
          try {
            await api.activateUser(userId!);
            setConfirmModal(null);
            fetchProfile();
          } catch { /* silent */ }
          finally { setActionLoading(false); }
        }}
      />
    </div>
  );
}
