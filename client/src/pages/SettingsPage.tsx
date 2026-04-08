import { useState, useEffect, useCallback } from "react";
import { User, Mail, Lock, Bell, Palette, Save, Globe, CheckCircle2, GitBranch, Link2, Plus, X, Check } from "lucide-react";
import Dropdown from "../components/ui/Dropdown";
import { useTheme } from "../contexts/ThemeContext";
import Loader from "../components/ui/Loader";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";

type Tab = "profile" | "account" | "notifications" | "appearance";

const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "profile", label: "Profile", icon: <User size={15} /> },
  { id: "account", label: "Account", icon: <Lock size={15} /> },
  { id: "notifications", label: "Notifications", icon: <Bell size={15} /> },
  { id: "appearance", label: "Appearance", icon: <Palette size={15} /> },
];

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className={`relative w-9 h-5 rounded-full cursor-pointer transition-colors duration-200 ${checked ? "bg-accent" : "bg-surface-4"}`}>
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform duration-200 ${checked ? "translate-x-4" : ""}`} />
    </button>
  );
}

function SuccessMsg({ msg }: { msg: string }) {
  if (!msg) return null;
  return <div className="p-3 bg-success/10 border border-success/20 rounded-md flex items-center gap-2"><CheckCircle2 size={14} className="text-success" /><p className="text-xs text-success font-medium">{msg}</p></div>;
}

function ErrorMsg({ msg }: { msg: string }) {
  if (!msg) return null;
  return <div className="p-3 bg-error/10 border border-error/20 rounded-md"><p className="text-xs text-error font-medium">{msg}</p></div>;
}

export default function SettingsPage() {
  const { user: currentUser, updateUser } = useAuth();
  const { prefs: themePrefs, setPrefs: setThemePrefs } = useTheme();
  const [activeTab, setActiveTab] = useState<Tab>("profile");
  const [loading, setLoading] = useState(true);

  // Profile
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileError, setProfileError] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [linkGithub, setLinkGithub] = useState("");
  const [linkLinkedin, setLinkLinkedin] = useState("");
  const [linkWebsite, setLinkWebsite] = useState("");

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState("");
  const [pwdError, setPwdError] = useState("");

  // Preferences (notification + appearance)
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsMsg, setPrefsMsg] = useState("");
  const [emailBugAssigned, setEmailBugAssigned] = useState(true);
  const [emailStatusChange, setEmailStatusChange] = useState(true);
  const [emailNewComment, setEmailNewComment] = useState(false);
  const [emailWeeklyDigest, setEmailWeeklyDigest] = useState(true);
  const [pushBugAssigned, setPushBugAssigned] = useState(true);
  const [pushStatusChange, setPushStatusChange] = useState(true);
  const [pushNewComment, setPushNewComment] = useState(true);
  const [density, setDensity] = useState("comfortable");
  const [fontSize, setFontSize] = useState("default");

  const fetchProfile = useCallback(async () => {
    try {
      const data = await api.getProfile();
      const u = data.user;
      setFullName(u.name || ""); setEmail(u.email || ""); setRole(u.role || "");
      setBio(u.bio || ""); setLocation(u.location || ""); setTimezone(u.timezone || "Asia/Kolkata");
      setSkills(u.skills || []);
      setLinkGithub(u.links?.github || ""); setLinkLinkedin(u.links?.linkedin || ""); setLinkWebsite(u.links?.website || "");
      // Preferences
      const p = u.preferences || {};
      setEmailBugAssigned(p.emailBugAssigned ?? true); setEmailStatusChange(p.emailStatusChange ?? true);
      setEmailNewComment(p.emailNewComment ?? false); setEmailWeeklyDigest(p.emailWeeklyDigest ?? true);
      setPushBugAssigned(p.pushBugAssigned ?? true); setPushStatusChange(p.pushStatusChange ?? true);
      setPushNewComment(p.pushNewComment ?? true);
      setDensity(p.density || "comfortable"); setFontSize(p.fontSize || "default");
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  async function handleProfileSave() {
    setProfileSaving(true); setProfileError(""); setProfileMsg("");
    try {
      const updated = await api.updateProfile({
        name: fullName, bio, location, timezone, skills,
        links: { github: linkGithub, linkedin: linkLinkedin, website: linkWebsite },
      });
      updateUser({ ...currentUser!, name: updated.name || fullName });
      setProfileMsg("Profile updated"); setTimeout(() => setProfileMsg(""), 3000);
    } catch (err) { setProfileError(err instanceof ApiError ? err.message : "Failed to update"); }
    finally { setProfileSaving(false); }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault(); setPwdError(""); setPwdMsg("");
    if (newPassword !== confirmPassword) { setPwdError("Passwords don't match"); return; }
    if (newPassword.length < 8) { setPwdError("Min 8 characters required"); return; }
    setPwdSaving(true);
    try {
      await api.changePassword(currentPassword, newPassword, confirmPassword);
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      setPwdMsg("Password updated"); setTimeout(() => setPwdMsg(""), 3000);
    } catch (err) { setPwdError(err instanceof ApiError ? err.message : "Failed to change password"); }
    finally { setPwdSaving(false); }
  }

  async function savePreferences(prefs: Record<string, any>) {
    setPrefsSaving(true); setPrefsMsg("");
    try {
      await api.updateProfile({ preferences: prefs });
      setPrefsMsg("Preferences saved"); setTimeout(() => setPrefsMsg(""), 3000);
    } catch { /* silent */ }
    finally { setPrefsSaving(false); }
  }

  async function saveNotifPrefs() {
    await savePreferences({ emailBugAssigned, emailStatusChange, emailNewComment, emailWeeklyDigest, pushBugAssigned, pushStatusChange, pushNewComment });
  }

  async function saveAppearancePrefs() {
    await savePreferences({ density: themePrefs.density, fontSize: themePrefs.fontSize, accentColor: themePrefs.accentColor });
  }

  const ACCENT_COLORS = ["#1E5185", "#2A9D8F", "#E07850", "#D88B07", "#1B9C4F", "#8B5CF6", "#EC4899", "#64748B", "#0EA5E9", "#F43F5E"];

  if (loading) return <Loader fullPage text="Loading settings..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Settings</h1>
        <p className="text-sm text-text-secondary mt-1">Manage your profile, account, and preferences.</p>
      </div>

      <div className="flex gap-6">
        <div className="w-[200px] shrink-0 space-y-1">
          {tabs.map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md cursor-pointer text-sm font-medium transition-colors duration-150 ${activeTab === tab.id ? "bg-accent-muted text-accent" : "text-text-secondary hover:bg-surface-3/60 hover:text-text-primary"}`}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-w-0">
          {/* ── Profile ── */}
          {activeTab === "profile" && (
            <div className="rounded-md bg-surface-2 border border-border">
              <div className="px-6 py-4 border-b border-border">
                <h2 className="text-sm font-semibold text-text-primary">Profile Information</h2>
                <p className="text-xs text-text-muted mt-0.5">Update your personal details.</p>
              </div>
              <div className="px-6 py-5 space-y-5">
                <SuccessMsg msg={profileMsg} /><ErrorMsg msg={profileError} />

                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-md bg-accent flex items-center justify-center text-white text-lg font-bold shrink-0 uppercase">{fullName?.[0] || "U"}</div>
                  <div><p className="text-sm text-text-primary font-medium">{fullName}</p><p className="text-xs text-text-muted">{email} · {role}</p></div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-text-secondary">Full Name</label>
                    <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-text-secondary">Location</label>
                    <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Chennai, India" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-text-secondary">Bio</label>
                  <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors resize-none" />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-text-secondary">Timezone</label>
                  <Dropdown options={[{ value: "Asia/Kolkata", label: "Asia/Kolkata (IST)" }, { value: "America/New_York", label: "America/New_York (EST)" }, { value: "Europe/London", label: "Europe/London (GMT)" }, { value: "Asia/Tokyo", label: "Asia/Tokyo (JST)" }, { value: "America/Los_Angeles", label: "America/Los_Angeles (PST)" }]} value={timezone} onChange={setTimezone} fullWidth />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-text-secondary">Links</label>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm focus-within:border-accent transition-colors">
                      <GitBranch size={13} className="text-text-muted shrink-0" />
                      <input type="text" value={linkGithub} onChange={(e) => setLinkGithub(e.target.value)} placeholder="github.com/user" className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted" />
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm focus-within:border-accent transition-colors">
                      <Link2 size={13} className="text-text-muted shrink-0" />
                      <input type="text" value={linkLinkedin} onChange={(e) => setLinkLinkedin(e.target.value)} placeholder="linkedin.com/in/user" className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted" />
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm focus-within:border-accent transition-colors">
                      <Globe size={13} className="text-text-muted shrink-0" />
                      <input type="text" value={linkWebsite} onChange={(e) => setLinkWebsite(e.target.value)} placeholder="yoursite.dev" className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted" />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-text-secondary">Skills & Technologies</label>
                  {skills.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-1">
                      {skills.map((s) => (
                        <span key={s} className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md bg-surface-1 border border-border text-text-secondary font-medium">
                          {s}<button type="button" onClick={() => setSkills(skills.filter((x) => x !== s))} className="cursor-pointer text-text-muted hover:text-error"><X size={11} /></button>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <input type="text" value={newSkill} onChange={(e) => setNewSkill(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && newSkill.trim()) { e.preventDefault(); if (!skills.includes(newSkill.trim())) setSkills([...skills, newSkill.trim()]); setNewSkill(""); }}} placeholder="Type a skill and press Enter" className="flex-1 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
                    <button type="button" onClick={() => { if (newSkill.trim() && !skills.includes(newSkill.trim())) { setSkills([...skills, newSkill.trim()]); setNewSkill(""); }}} className="w-9 h-9 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white flex items-center justify-center transition-colors shrink-0"><Plus size={14} /></button>
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-border flex justify-end">
                <button disabled={profileSaving} onClick={handleProfileSave} className="flex items-center gap-1.5 px-4 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors disabled:opacity-70">
                  <Save size={14} /> {profileSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          )}

          {/* ── Account ── */}
          {activeTab === "account" && (
            <div className="space-y-4">
              <div className="rounded-md bg-surface-2 border border-border">
                <div className="px-6 py-4 border-b border-border">
                  <h2 className="text-sm font-semibold text-text-primary">Change Password</h2>
                  <p className="text-xs text-text-muted mt-0.5">Keep your account secure.</p>
                </div>
                <form onSubmit={handlePasswordChange}>
                  <div className="px-6 py-5 space-y-4">
                    <SuccessMsg msg={pwdMsg} /><ErrorMsg msg={pwdError} />
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-text-secondary">Current Password</label>
                      <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-surface-1 border border-border text-sm focus-within:border-accent transition-colors">
                        <Lock size={13} className="text-text-muted" />
                        <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Enter current password" className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-text-secondary">New Password</label>
                        <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Min 8 characters" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-text-secondary">Confirm Password</label>
                        <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter new password" className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted" />
                      </div>
                    </div>
                  </div>
                  <div className="px-6 py-4 border-t border-border flex justify-end">
                    <button disabled={pwdSaving} type="submit" className="flex items-center gap-1.5 px-4 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors disabled:opacity-70">
                      <Lock size={14} /> {pwdSaving ? "Updating..." : "Update Password"}
                    </button>
                  </div>
                </form>
              </div>
              <div className="rounded-md bg-surface-2 border border-border">
                <div className="px-6 py-4 border-b border-border"><h2 className="text-sm font-semibold text-text-primary">Account Info</h2></div>
                <div className="px-6 py-4 space-y-3">
                  <div className="flex items-center gap-3 py-2"><Mail size={14} className="text-text-muted" /><div><p className="text-sm text-text-primary">{email}</p><p className="text-xs text-text-muted">Email address</p></div></div>
                  <div className="flex items-center gap-3 py-2"><User size={14} className="text-text-muted" /><div><p className="text-sm text-text-primary capitalize">{role}</p><p className="text-xs text-text-muted">Account role</p></div></div>
                </div>
              </div>
            </div>
          )}

          {/* ── Notifications ── */}
          {activeTab === "notifications" && (
            <div className="space-y-4">
              <SuccessMsg msg={prefsMsg} />

              {/* Email notifications */}
              <div className="rounded-md bg-surface-2 border border-border">
                <div className="px-6 py-4 border-b border-border">
                  <h2 className="text-sm font-semibold text-text-primary">Email Notifications</h2>
                  <p className="text-xs text-text-muted mt-0.5">When enabled, TraceX sends an email to your inbox for each event. Requires SMTP configured on server.</p>
                </div>
                <div className="px-6 py-4 space-y-4">
                  {[
                    { label: "Bug assigned to me", desc: "Receive an email when someone assigns a bug to you. Includes bug ID, title, project name, and a direct link.", checked: emailBugAssigned, onChange: setEmailBugAssigned },
                    { label: "Bug status changes", desc: "Get an email when a bug you're assigned to changes status (e.g. Todo → In Progress → Complete).", checked: emailStatusChange, onChange: setEmailStatusChange },
                    { label: "New remarks on my bugs", desc: "Receive an email when someone adds a remark on a bug you reported or are assigned to.", checked: emailNewComment, onChange: setEmailNewComment },
                    { label: "Weekly digest", desc: "A weekly summary email with bug activity, resolution stats, and team progress across your projects.", checked: emailWeeklyDigest, onChange: setEmailWeeklyDigest },
                  ].map((n) => (
                    <div key={n.label} className="flex items-start justify-between gap-4 py-1">
                      <div className="flex-1">
                        <p className="text-sm text-text-primary font-medium">{n.label}</p>
                        <p className="text-xs text-text-muted mt-0.5 leading-relaxed">{n.desc}</p>
                      </div>
                      <Toggle checked={n.checked} onChange={n.onChange} />
                    </div>
                  ))}
                </div>
              </div>

              {/* In-app (push) notifications */}
              <div className="rounded-md bg-surface-2 border border-border">
                <div className="px-6 py-4 border-b border-border">
                  <h2 className="text-sm font-semibold text-text-primary">In-App Notifications</h2>
                  <p className="text-xs text-text-muted mt-0.5">Controls whether notifications appear in the bell icon and notifications page. Disabling will hide them completely.</p>
                </div>
                <div className="px-6 py-4 space-y-4">
                  {[
                    { label: "Bug assigned to me", desc: "Show in-app notification when a bug is assigned to you.", checked: pushBugAssigned, onChange: setPushBugAssigned },
                    { label: "Bug status changes", desc: "Show in-app notification when bug status changes.", checked: pushStatusChange, onChange: setPushStatusChange },
                    { label: "New remarks on my bugs", desc: "Show in-app notification when remarks are added.", checked: pushNewComment, onChange: setPushNewComment },
                  ].map((n) => (
                    <div key={n.label} className="flex items-start justify-between gap-4 py-1">
                      <div className="flex-1">
                        <p className="text-sm text-text-primary font-medium">{n.label}</p>
                        <p className="text-xs text-text-muted mt-0.5 leading-relaxed">{n.desc}</p>
                      </div>
                      <Toggle checked={n.checked} onChange={n.onChange} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Info box */}
              <div className="bg-surface-1 border border-border rounded-md px-4 py-3 flex items-start gap-2">
                <Mail size={14} className="text-text-muted shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-text-secondary">Email notifications are sent to <strong>{email}</strong>. Each email includes a link to manage your preferences.</p>
                </div>
              </div>

              <div className="flex justify-end">
                <button disabled={prefsSaving} onClick={saveNotifPrefs} className="flex items-center gap-1.5 px-4 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors disabled:opacity-70">
                  <Save size={14} /> {prefsSaving ? "Saving..." : "Save Preferences"}
                </button>
              </div>
            </div>
          )}

          {/* ── Appearance ── */}
          {activeTab === "appearance" && (
            <div className="space-y-4">
              <SuccessMsg msg={prefsMsg} />
              <div className="rounded-md bg-surface-2 border border-border">
                <div className="px-6 py-4 border-b border-border">
                  <h2 className="text-sm font-semibold text-text-primary">Appearance</h2>
                  <p className="text-xs text-text-muted mt-0.5">Changes apply instantly. Save to persist across sessions.</p>
                </div>
                <div className="px-6 py-5 space-y-6">
                  {/* Density */}
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-text-secondary">Layout Density</label>
                    <p className="text-[10px] text-text-muted mb-1">Controls spacing and padding across all tables and cards.</p>
                    <div className="flex gap-2">
                      {[
                        { id: "compact", label: "Compact", desc: "Tighter spacing, more data visible" },
                        { id: "comfortable", label: "Comfortable", desc: "Balanced spacing (default)" },
                        { id: "spacious", label: "Spacious", desc: "More breathing room" },
                      ].map((d) => (
                        <button key={d.id} onClick={() => setThemePrefs({ density: d.id })} className={`flex-1 px-4 py-3 rounded-md cursor-pointer text-left transition-colors ${themePrefs.density === d.id ? "bg-accent text-white" : "bg-surface-1 border border-border text-text-secondary hover:border-border-hover"}`}>
                          <p className={`text-sm font-medium ${themePrefs.density === d.id ? "text-white" : "text-text-primary"}`}>{d.label}</p>
                          <p className={`text-[10px] mt-0.5 ${themePrefs.density === d.id ? "text-white/70" : "text-text-muted"}`}>{d.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Font Size */}
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-text-secondary">Font Size</label>
                    <p className="text-[10px] text-text-muted mb-1">Changes the base text size across the entire app.</p>
                    <div className="flex gap-2">
                      {[
                        { id: "small", label: "Small", sample: "13px" },
                        { id: "default", label: "Default", sample: "14px" },
                        { id: "large", label: "Large", sample: "15px" },
                      ].map((f) => (
                        <button key={f.id} onClick={() => setThemePrefs({ fontSize: f.id })} className={`flex-1 px-4 py-3 rounded-md cursor-pointer text-left transition-colors ${themePrefs.fontSize === f.id ? "bg-accent text-white" : "bg-surface-1 border border-border text-text-secondary hover:border-border-hover"}`}>
                          <p className={`text-sm font-medium ${themePrefs.fontSize === f.id ? "text-white" : "text-text-primary"}`}>{f.label}</p>
                          <p className={`text-[10px] mt-0.5 ${themePrefs.fontSize === f.id ? "text-white/70" : "text-text-muted"}`}>{f.sample}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Theme Color */}
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-text-secondary">Accent Color</label>
                    <p className="text-[10px] text-text-muted mb-1">Changes buttons, links, active states, and highlights across the app.</p>
                    <div className="flex items-center gap-2">
                      {ACCENT_COLORS.map((c) => (
                        <button
                          key={c}
                          onClick={() => setThemePrefs({ accentColor: c })}
                          className="w-8 h-8 rounded-md cursor-pointer border-2 transition-all flex items-center justify-center"
                          style={{ backgroundColor: c, borderColor: themePrefs.accentColor === c ? "#000" : "transparent" }}
                        >
                          {themePrefs.accentColor === c && <Check size={14} className="text-white" />}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-surface-1 border border-border text-sm focus-within:border-accent transition-colors">
                        <span className="w-4 h-4 rounded" style={{ backgroundColor: themePrefs.accentColor }} />
                        <input
                          type="text"
                          value={themePrefs.accentColor}
                          onChange={(e) => {
                            const v = e.target.value;
                            if (/^#[0-9A-Fa-f]{0,6}$/.test(v)) {
                              if (v.length === 7) setThemePrefs({ accentColor: v });
                              // Allow partial typing
                            }
                          }}
                          maxLength={7}
                          className="w-20 bg-transparent outline-none text-text-primary font-mono text-xs"
                        />
                      </div>
                      <p className="text-xs text-text-muted">Or enter any hex color</p>
                    </div>
                  </div>

                  {/* Preview */}
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-text-secondary">Preview</label>
                    <div className="bg-surface-1 border border-border rounded-md p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <button className="px-3 py-1.5 rounded-md bg-accent text-white text-xs font-medium">Primary Button</button>
                        <button className="px-3 py-1.5 rounded-md border border-border text-xs text-text-secondary">Secondary</button>
                        <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-accent-muted text-accent">Badge</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-accent font-medium cursor-pointer">Link text</span>
                        <span className="text-text-primary">Normal text</span>
                        <span className="text-text-muted">Muted text</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex justify-end">
                <button disabled={prefsSaving} onClick={saveAppearancePrefs} className="flex items-center gap-1.5 px-4 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors disabled:opacity-70">
                  <Save size={14} /> {prefsSaving ? "Saving..." : "Save Preferences"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
