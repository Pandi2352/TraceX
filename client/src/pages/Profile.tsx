import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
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
  Settings,
  TrendingUp,
  GitBranch,
  Link2,
  Pencil,
  Plus,
  X,
} from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import Loader from "../components/ui/Loader";
import ErrorBanner from "../components/ui/ErrorBanner";
import Modal from "../components/ui/Modal";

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

export default function Profile() {
  const navigate = useNavigate();
  const { updateUser } = useAuth();

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Edit modal
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [formName, setFormName] = useState("");
  const [formBio, setFormBio] = useState("");
  const [formLocation, setFormLocation] = useState("");
  const [formTimezone, setFormTimezone] = useState("");
  const [formGithub, setFormGithub] = useState("");
  const [formLinkedin, setFormLinkedin] = useState("");
  const [formWebsite, setFormWebsite] = useState("");
  const [formSkills, setFormSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");

  const fetchProfile = useCallback(async () => {
    try {
      setError("");
      const data = await api.getProfile();
      setProfile(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load profile");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  function openEdit() {
    if (!profile) return;
    const u = profile.user;
    setFormName(u.name || "");
    setFormBio(u.bio || "");
    setFormLocation(u.location || "");
    setFormTimezone(u.timezone || "");
    setFormGithub(u.links?.github || "");
    setFormLinkedin(u.links?.linkedin || "");
    setFormWebsite(u.links?.website || "");
    setFormSkills(u.skills || []);
    setNewSkill("");
    setSaveError("");
    setEditOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveError("");
    try {
      const updated = await api.updateProfile({
        name: formName,
        bio: formBio,
        location: formLocation,
        timezone: formTimezone,
        skills: formSkills,
        links: { github: formGithub, linkedin: formLinkedin, website: formWebsite },
      });
      // Update auth context with new name
      updateUser({ ...profile.user, ...updated, mustChangePassword: false });
      setEditOpen(false);
      fetchProfile();
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Failed to update profile");
    } finally {
      setSaving(false);
    }
  }

  function addSkill() {
    const s = newSkill.trim();
    if (s && !formSkills.includes(s)) {
      setFormSkills([...formSkills, s]);
      setNewSkill("");
    }
  }

  if (loading) return <Loader fullPage text="Loading profile..." />;
  if (error) return <div className="py-12"><ErrorBanner message={error} onRetry={fetchProfile} /></div>;
  if (!profile) return null;

  const u = profile.user;
  const stats = profile.stats;
  const projects = profile.projects || [];

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="rounded-md bg-surface-2 border border-border overflow-hidden">
        <div className="px-6 pt-6 pb-6">
          <div className="flex items-start gap-5">
            <div className="w-14 h-14 rounded-md bg-accent flex items-center justify-center text-white text-lg font-bold shrink-0 uppercase">
              {u.name?.[0]}
            </div>
            <div className="flex-1 flex items-start justify-between">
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
              <button
                onClick={openEdit}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer text-sm text-text-secondary border border-border hover:bg-surface-3/60 transition-colors duration-150"
              >
                <Pencil size={13} /> Edit Profile
              </button>
            </div>
          </div>

          {u.bio && <p className="text-sm text-text-secondary mt-4 leading-relaxed">{u.bio}</p>}

          <div className="flex items-center gap-5 mt-4 text-xs text-text-muted flex-wrap">
            <span className="flex items-center gap-1.5"><Mail size={12} /> {u.email}</span>
            {u.location && <span className="flex items-center gap-1.5"><MapPin size={12} /> {u.location}</span>}
            {u.timezone && <span className="flex items-center gap-1.5"><Clock size={12} /> {u.timezone}</span>}
            <span className="flex items-center gap-1.5"><Calendar size={12} /> Joined {new Date(u.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</span>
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
                <p className="text-xs text-text-muted">No skills added yet. Click "Edit Profile" to add.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Profile" size="wide">
        <form onSubmit={handleSave} className="space-y-4">
          {saveError && (
            <div className="p-3 bg-error/10 border border-error/20 rounded-md">
              <p className="text-xs text-error font-medium">{saveError}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Full Name</label>
              <input value={formName} onChange={(e) => setFormName(e.target.value)} type="text" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors" />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Location</label>
              <input value={formLocation} onChange={(e) => setFormLocation(e.target.value)} type="text" placeholder="e.g. Chennai, India" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Bio</label>
            <textarea value={formBio} onChange={(e) => setFormBio(e.target.value)} rows={3} placeholder="Tell us about yourself" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors resize-none placeholder:text-text-muted" />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-secondary">Timezone</label>
            <input value={formTimezone} onChange={(e) => setFormTimezone(e.target.value)} type="text" placeholder="e.g. Asia/Kolkata" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
          </div>

          {/* Links */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-text-secondary">Links</label>
            <div className="grid grid-cols-3 gap-3">
              <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm focus-within:border-accent transition-colors">
                <GitBranch size={13} className="text-text-muted shrink-0" />
                <input value={formGithub} onChange={(e) => setFormGithub(e.target.value)} type="text" placeholder="github.com/username" className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted" />
              </div>
              <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm focus-within:border-accent transition-colors">
                <Link2 size={13} className="text-text-muted shrink-0" />
                <input value={formLinkedin} onChange={(e) => setFormLinkedin(e.target.value)} type="text" placeholder="linkedin.com/in/username" className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted" />
              </div>
              <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm focus-within:border-accent transition-colors">
                <Globe size={13} className="text-text-muted shrink-0" />
                <input value={formWebsite} onChange={(e) => setFormWebsite(e.target.value)} type="text" placeholder="yoursite.dev" className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted" />
              </div>
            </div>
          </div>

          {/* Skills */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-text-secondary">Skills</label>
            {formSkills.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formSkills.map((skill) => (
                  <span key={skill} className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md bg-surface-1 border border-border text-text-secondary font-medium">
                    {skill}
                    <button type="button" onClick={() => setFormSkills(formSkills.filter((s) => s !== skill))} className="cursor-pointer text-text-muted hover:text-error transition-colors">
                      <X size={11} />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }}
                type="text"
                placeholder="Type a skill and press Enter"
                className="flex-1 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted"
              />
              <button type="button" onClick={addSkill} className="w-9 h-9 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white flex items-center justify-center transition-colors shrink-0">
                <Plus size={14} />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <button type="button" onClick={() => setEditOpen(false)} className="px-3 py-1.5 rounded-md cursor-pointer text-sm text-text-secondary border border-border hover:bg-surface-3/60 transition-colors duration-150">
              Cancel
            </button>
            <button disabled={saving} type="submit" className="px-4 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150 disabled:opacity-70">
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
