import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Bug,
  User,
  Tag,
  Calendar,
  Clock,
  ChevronDown,
  Edit3,
  Check,
  X,
  MessageSquare,
  Activity,
  FileText,
  Send,
  Loader2,
  AlertTriangle,
  FolderKanban,
  Layers,
  Circle,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import Breadcrumb from "../components/ui/Breadcrumb";

type BugStatus = "todo" | "in_progress" | "in_review" | "complete" | "closed";
type Priority = "P0" | "P1" | "P2" | "P3";
type BugSource = "frontend" | "backend" | "api" | "database" | "devops" | "design" | "other";

interface BugUser {
  _id: string;
  name: string;
  email: string;
}

interface BugDetail {
  _id: string;
  bugKey: string;
  title: string;
  description: string;
  status: BugStatus;
  priority: Priority;
  source: BugSource;
  assignee?: BugUser;
  reporter: BugUser;
  tags: string[];
  reproductionSteps?: string;
  stackTrace?: string;
  projectId: { _id: string; name: string; key: string };
  createdAt: string;
  updatedAt: string;
}

interface Comment {
  id: string;
  author: string;
  avatar: string;
  content: string;
  time: string;
}

// ── Configs ──────────────────────────────────────────────────────────────────

const statusConfig: Record<BugStatus, { label: string; color: string; bg: string; dot: string }> = {
  todo:        { label: "Todo",        color: "text-text-secondary", bg: "bg-surface-3",     dot: "bg-slate-400" },
  in_progress: { label: "In Progress", color: "text-warning",        bg: "bg-warning/10",    dot: "bg-yellow-400" },
  in_review:   { label: "In Review",   color: "text-accent",         bg: "bg-accent/10",     dot: "bg-blue-500" },
  complete:    { label: "Complete",    color: "text-success",        bg: "bg-success/10",    dot: "bg-green-500" },
  closed:      { label: "Closed",      color: "text-text-muted",     bg: "bg-surface-3",     dot: "bg-gray-400" },
};

const priorityConfig: Record<Priority, { label: string; color: string; bg: string }> = {
  P0: { label: "P0 — Critical", color: "text-error",   bg: "bg-error/10" },
  P1: { label: "P1 — High",     color: "text-warning", bg: "bg-warning/10" },
  P2: { label: "P2 — Medium",   color: "text-accent",  bg: "bg-accent/10" },
  P3: { label: "P3 — Low",      color: "text-text-muted", bg: "bg-surface-3" },
};

const sourceLabels: Record<BugSource, string> = {
  frontend: "Frontend", backend: "Backend", api: "API",
  database: "Database", devops: "DevOps", design: "Design", other: "Other",
};

const ALL_STATUSES: BugStatus[] = ["todo", "in_progress", "in_review", "complete", "closed"];
const ALL_PRIORITIES: Priority[] = ["P0", "P1", "P2", "P3"];

// ── Field dropdown ────────────────────────────────────────────────────────────

function FieldDropdown<T extends string>({
  options,
  current,
  renderOption,
  renderTrigger,
  onSelect,
}: {
  options: T[];
  current: T;
  renderOption: (v: T) => React.ReactNode;
  renderTrigger: (v: T) => React.ReactNode;
  onSelect: (v: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function outside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((p) => !p)}
        className="flex items-center gap-1.5 cursor-pointer group"
      >
        {renderTrigger(current)}
        <ChevronDown size={12} className="text-text-muted group-hover:text-text-primary transition-colors" />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1 z-50 w-44 py-1 rounded-md bg-white border border-border shadow-lg">
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => { onSelect(opt); setOpen(false); }}
              className={`w-full text-left flex items-center gap-2 px-3 py-1.5 text-xs transition-colors cursor-pointer hover:bg-surface-3/60 ${current === opt ? "font-semibold" : ""}`}
            >
              {renderOption(opt)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

type Tab = "details" | "activity";

export default function BugDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token, user } = useAuth();

  const [bug, setBug] = useState<BugDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("details");

  // Inline edit states
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState("");
  const [editingSteps, setEditingSteps] = useState(false);
  const [stepsDraft, setStepsDraft] = useState("");
  const [editingTrace, setEditingTrace] = useState(false);
  const [traceDraft, setTraceDraft] = useState("");
  const [saving, setSaving] = useState(false);

  // Comments (local mock for now — backend can be extended)
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentDraft, setCommentDraft] = useState("");

  // ── Fetch ─────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!id || !token) return;
    setLoading(true);
    fetch(`/api/bugs/${id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setBug(json.data);
        else setError(json.message || "Failed to load bug");
      })
      .catch(() => setError("Network error"))
      .finally(() => setLoading(false));
  }, [id, token]);

  // ── Update helper ─────────────────────────────────────────────────────────

  async function patch(updates: Record<string, any>) {
    if (!bug) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/bugs/${bug._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(updates),
      });
      const json = await res.json();
      if (json.success) setBug(json.data);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  // ── Status / Priority quick-change ────────────────────────────────────────

  function changeStatus(status: BugStatus) {
    if (!bug) return;
    setBug({ ...bug, status }); // optimistic
    patch({ status });
  }

  function changePriority(priority: Priority) {
    if (!bug) return;
    setBug({ ...bug, priority }); // optimistic
    patch({ priority });
  }

  // ── Title inline save ─────────────────────────────────────────────────────

  function saveTitle() {
    if (!titleDraft.trim() || !bug) return;
    setBug({ ...bug, title: titleDraft.trim() });
    patch({ title: titleDraft.trim() });
    setEditingTitle(false);
  }

  // ── Comment submit ────────────────────────────────────────────────────────

  function submitComment() {
    if (!commentDraft.trim() || !user) return;
    const newComment: Comment = {
      id: Date.now().toString(),
      author: (user as any).name || "You",
      avatar: ((user as any).name?.[0] || "Y").toUpperCase(),
      content: commentDraft.trim(),
      time: "Just now",
    };
    setComments((prev) => [...prev, newComment]);
    setCommentDraft("");
  }

  // ── Guard states ──────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={24} className="animate-spin text-accent" />
        <span className="ml-3 text-sm text-text-muted">Loading bug…</span>
      </div>
    );
  }

  if (error || !bug) {
    return (
      <div className="py-16 text-center space-y-3">
        <AlertTriangle size={32} className="mx-auto text-error/60" />
        <p className="text-sm text-text-muted">{error || "Bug not found"}</p>
        <button onClick={() => navigate(-1)} className="text-xs text-accent hover:underline cursor-pointer">
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: "Projects", path: "/projects" },
        { label: bug.projectId?.name || "Project", path: `/projects/${bug.projectId?._id}/bugs` },
        { label: bug.bugKey },
      ]} />

      {/* Header Row */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <button
            onClick={() => navigate(-1)}
            className="mt-0.5 shrink-0 w-7 h-7 flex items-center justify-center rounded-md cursor-pointer text-text-muted border border-border hover:bg-surface-3/60 hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={14} />
          </button>
          <div className="flex-1 min-w-0">
            {/* Bug Key badge + status */}
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="font-mono text-xs font-semibold text-text-muted bg-surface-3 px-2 py-0.5 rounded-md">
                {bug.bugKey}
              </span>
              <FieldDropdown<BugStatus>
                options={ALL_STATUSES}
                current={bug.status}
                onSelect={changeStatus}
                renderTrigger={(v) => (
                  <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-md ${statusConfig[v].bg} ${statusConfig[v].color}`}>
                    <Circle size={6} className={`fill-current ${statusConfig[v].dot}`} />
                    {statusConfig[v].label}
                  </span>
                )}
                renderOption={(v) => (
                  <span className={`flex items-center gap-1.5 ${statusConfig[v].color}`}>
                    <Circle size={6} className={`fill-current ${statusConfig[v].dot}`} />
                    {statusConfig[v].label}
                  </span>
                )}
              />
              {saving && <Loader2 size={12} className="animate-spin text-text-muted" />}
            </div>

            {/* Title — inline editable */}
            {editingTitle ? (
              <div className="flex items-start gap-2">
                <input
                  autoFocus
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") saveTitle(); if (e.key === "Escape") setEditingTitle(false); }}
                  className="flex-1 text-xl font-bold text-text-primary bg-transparent border-b-2 border-accent outline-none"
                />
                <button onClick={saveTitle} className="mt-1 cursor-pointer text-success hover:text-success transition-colors"><Check size={16} /></button>
                <button onClick={() => setEditingTitle(false)} className="mt-1 cursor-pointer text-text-muted hover:text-error transition-colors"><X size={16} /></button>
              </div>
            ) : (
              <button
                onClick={() => { setTitleDraft(bug.title); setEditingTitle(true); }}
                className="group text-left text-xl font-bold text-text-primary hover:text-accent transition-colors cursor-text w-full flex items-start gap-2"
              >
                <span>{bug.title}</span>
                <Edit3 size={13} className="mt-1.5 shrink-0 opacity-0 group-hover:opacity-100 text-text-muted transition-opacity" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Two-column layout: main left + sidebar right */}
      <div className="flex gap-6 items-start">

        {/* ── LEFT: Main content ─────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 space-y-4">

          {/* Tab strip */}
          <div className="flex items-center gap-1 border-b border-border">
            {([
              { id: "details" as Tab, label: "Details", icon: <FileText size={13} /> },
              { id: "activity" as Tab, label: "Activity", icon: <Activity size={13} /> },
            ]).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border-b-2 -mb-px cursor-pointer transition-colors duration-150 ${
                  tab === t.id
                    ? "border-accent text-accent"
                    : "border-transparent text-text-secondary hover:text-text-primary"
                }`}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {/* ── DETAILS TAB ─────────────────────────────────────────────── */}
          {tab === "details" && (
            <div className="space-y-5">

              {/* Description */}
              <Section title="Description">
                {editingDesc ? (
                  <div className="space-y-2">
                    <textarea
                      autoFocus
                      rows={6}
                      value={descDraft}
                      onChange={(e) => setDescDraft(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-md bg-surface-1 border border-accent text-sm text-text-primary outline-none resize-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => { patch({ description: descDraft }); setBug({ ...bug, description: descDraft }); setEditingDesc(false); }}
                        className="px-3 py-1 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-xs font-medium transition-colors"
                      >Save</button>
                      <button onClick={() => setEditingDesc(false)} className="px-3 py-1 rounded-md cursor-pointer text-xs text-text-secondary border border-border hover:bg-surface-3/60 transition-colors">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <EditableText text={bug.description} onEdit={() => { setDescDraft(bug.description); setEditingDesc(true); }} />
                )}
              </Section>

              {/* Reproduction Steps */}
              <Section
                title="Reproduction Steps"
                action={!editingSteps ? (
                  <button onClick={() => { setStepsDraft(bug.reproductionSteps || ""); setEditingSteps(true); }} className="text-[11px] text-accent hover:underline cursor-pointer">Edit</button>
                ) : undefined}
              >
                {editingSteps ? (
                  <div className="space-y-2">
                    <textarea
                      autoFocus
                      rows={5}
                      value={stepsDraft}
                      placeholder={"1. Go to...\n2. Click on...\n3. Expected: ...\n4. Actual: ..."}
                      onChange={(e) => setStepsDraft(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-md bg-surface-1 border border-accent text-sm text-text-primary outline-none resize-none placeholder:text-text-muted font-mono"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => { patch({ reproductionSteps: stepsDraft }); setBug({ ...bug, reproductionSteps: stepsDraft }); setEditingSteps(false); }}
                        className="px-3 py-1 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-xs font-medium transition-colors"
                      >Save</button>
                      <button onClick={() => setEditingSteps(false)} className="px-3 py-1 rounded-md cursor-pointer text-xs text-text-secondary border border-border hover:bg-surface-3/60 transition-colors">Cancel</button>
                    </div>
                  </div>
                ) : bug.reproductionSteps ? (
                  <EditableText text={bug.reproductionSteps} mono onEdit={() => { setStepsDraft(bug.reproductionSteps || ""); setEditingSteps(true); }} />
                ) : (
                  <button onClick={() => { setStepsDraft(""); setEditingSteps(true); }} className="text-xs text-text-muted hover:text-accent cursor-pointer transition-colors">
                    + Add reproduction steps
                  </button>
                )}
              </Section>

              {/* Stack Trace */}
              <Section
                title="Stack Trace"
                action={!editingTrace ? (
                  <button onClick={() => { setTraceDraft(bug.stackTrace || ""); setEditingTrace(true); }} className="text-[11px] text-accent hover:underline cursor-pointer">Edit</button>
                ) : undefined}
              >
                {editingTrace ? (
                  <div className="space-y-2">
                    <textarea
                      autoFocus
                      rows={6}
                      value={traceDraft}
                      placeholder="Paste stack trace here..."
                      onChange={(e) => setTraceDraft(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-md bg-surface-1 border border-accent text-xs text-text-primary outline-none resize-none placeholder:text-text-muted font-mono"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => { patch({ stackTrace: traceDraft }); setBug({ ...bug, stackTrace: traceDraft }); setEditingTrace(false); }}
                        className="px-3 py-1 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-xs font-medium transition-colors"
                      >Save</button>
                      <button onClick={() => setEditingTrace(false)} className="px-3 py-1 rounded-md cursor-pointer text-xs text-text-secondary border border-border hover:bg-surface-3/60 transition-colors">Cancel</button>
                    </div>
                  </div>
                ) : bug.stackTrace ? (
                  <pre className="text-[11px] text-text-secondary font-mono whitespace-pre-wrap bg-surface-1 border border-border rounded-md p-3 overflow-x-auto max-h-48">
                    {bug.stackTrace}
                  </pre>
                ) : (
                  <button onClick={() => { setTraceDraft(""); setEditingTrace(true); }} className="text-xs text-text-muted hover:text-accent cursor-pointer transition-colors">
                    + Add stack trace
                  </button>
                )}
              </Section>

              {/* Comments */}
              <Section title="Comments" icon={<MessageSquare size={13} />}>
                <div className="space-y-3">
                  {comments.length === 0 && (
                    <p className="text-xs text-text-muted">No comments yet. Be the first to comment.</p>
                  )}
                  {comments.map((c) => (
                    <div key={c.id} className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                        {c.avatar}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-medium text-text-primary">{c.author}</span>
                          <span className="text-[10px] text-text-muted">{c.time}</span>
                        </div>
                        <p className="text-sm text-text-secondary leading-relaxed">{c.content}</p>
                      </div>
                    </div>
                  ))}

                  {/* Add comment */}
                  <div className="flex items-start gap-3 pt-2 border-t border-border">
                    <div className="w-7 h-7 rounded-md bg-accent/20 flex items-center justify-center text-accent text-[10px] font-bold shrink-0">
                      {((user as any)?.name?.[0] || "Y").toUpperCase()}
                    </div>
                    <div className="flex-1 space-y-2">
                      <textarea
                        rows={3}
                        value={commentDraft}
                        onChange={(e) => setCommentDraft(e.target.value)}
                        placeholder="Add a comment…"
                        onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submitComment(); }}
                        className="w-full px-3 py-2 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors resize-none placeholder:text-text-muted"
                      />
                      <button
                        onClick={submitComment}
                        disabled={!commentDraft.trim()}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Send size={12} /> Comment
                      </button>
                    </div>
                  </div>
                </div>
              </Section>
            </div>
          )}

          {/* ── ACTIVITY TAB ────────────────────────────────────────────── */}
          {tab === "activity" && (
            <div className="space-y-3">
              {[
                { icon: <Bug size={12} />, text: `Bug <strong>${bug.bugKey}</strong> created`, time: formatDate(bug.createdAt), user: bug.reporter?.name },
                { icon: <Activity size={12} />, text: `Status set to <strong>${statusConfig[bug.status].label}</strong>`, time: formatDate(bug.updatedAt), user: bug.reporter?.name },
              ].map((entry, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-md bg-surface-3 flex items-center justify-center text-text-muted shrink-0 mt-0.5">
                    {entry.icon}
                  </div>
                  <div>
                    <p className="text-xs text-text-secondary" dangerouslySetInnerHTML={{ __html: entry.text }} />
                    <p className="text-[10px] text-text-muted mt-0.5">{entry.user} · {entry.time}</p>
                  </div>
                </div>
              ))}
              <p className="text-xs text-text-muted pt-2">Full activity log coming soon.</p>
            </div>
          )}
        </div>

        {/* ── RIGHT: Info sidebar ──────────────────────────────────────────── */}
        <aside className="w-64 shrink-0 space-y-4">

          {/* Priority */}
          <SideField label="Priority" icon={<Tag size={12} />}>
            <FieldDropdown<Priority>
              options={ALL_PRIORITIES}
              current={bug.priority}
              onSelect={changePriority}
              renderTrigger={(v) => (
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-md ${priorityConfig[v].bg} ${priorityConfig[v].color}`}>
                  {priorityConfig[v].label}
                </span>
              )}
              renderOption={(v) => (
                <span className={`${priorityConfig[v].color} font-medium`}>{priorityConfig[v].label}</span>
              )}
            />
          </SideField>

          {/* Source */}
          <SideField label="Source" icon={<Layers size={12} />}>
            <span className="text-xs text-text-secondary">{sourceLabels[bug.source]}</span>
          </SideField>

          {/* Project */}
          <SideField label="Project" icon={<FolderKanban size={12} />}>
            <span className="text-xs text-text-secondary font-medium">
              {bug.projectId?.name}
            </span>
          </SideField>

          {/* Reporter */}
          <SideField label="Reporter" icon={<User size={12} />}>
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-md bg-accent flex items-center justify-center text-white text-[9px] font-bold shrink-0">
                {bug.reporter?.name?.[0]?.toUpperCase()}
              </div>
              <span className="text-xs text-text-secondary">{bug.reporter?.name}</span>
            </div>
          </SideField>

          {/* Assignee */}
          <SideField label="Assignee" icon={<User size={12} />}>
            {bug.assignee ? (
              <div className="flex items-center gap-1.5">
                <div className="w-5 h-5 rounded-md bg-success/20 flex items-center justify-center text-success text-[9px] font-bold shrink-0">
                  {bug.assignee.name?.[0]?.toUpperCase()}
                </div>
                <span className="text-xs text-text-secondary">{bug.assignee.name}</span>
              </div>
            ) : (
              <span className="text-xs text-text-muted">Unassigned</span>
            )}
          </SideField>

          {/* Tags */}
          {bug.tags?.length > 0 && (
            <SideField label="Tags" icon={<Tag size={12} />}>
              <div className="flex flex-wrap gap-1">
                {bug.tags.map((tag) => (
                  <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-surface-3 text-text-muted border border-border">
                    {tag}
                  </span>
                ))}
              </div>
            </SideField>
          )}

          {/* Dates */}
          <SideField label="Created" icon={<Calendar size={12} />}>
            <span className="text-xs text-text-muted">{formatDate(bug.createdAt)}</span>
          </SideField>
          <SideField label="Updated" icon={<Clock size={12} />}>
            <span className="text-xs text-text-muted">{formatDate(bug.updatedAt)}</span>
          </SideField>

          {/* View Project Bugs */}
          <button
            onClick={() => navigate(`/projects/${bug.projectId._id}/bugs`)}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-md cursor-pointer border border-border text-xs text-text-secondary hover:bg-surface-3/60 hover:text-text-primary transition-colors"
          >
            <Bug size={12} /> View All Project Bugs
          </button>
        </aside>
      </div>
    </div>
  );
}

// ── Sub-components ───────────────────────────────────────────────────────────

function Section({ title, icon, action, children }: {
  title: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-md bg-surface-2 border border-border overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-surface-1/50">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary uppercase tracking-wide">
          {icon} {title}
        </h3>
        {action}
      </div>
      <div className="px-4 py-3.5">{children}</div>
    </div>
  );
}

function SideField({ label, icon, children }: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-text-muted uppercase tracking-wide mb-1.5">
        {icon} {label}
      </div>
      {children}
    </div>
  );
}

function EditableText({ text, mono, onEdit }: { text: string; mono?: boolean; onEdit: () => void }) {
  return (
    <button onClick={onEdit} className="group text-left w-full cursor-text">
      <p className={`text-sm text-text-secondary leading-relaxed group-hover:text-text-primary transition-colors ${mono ? "font-mono text-xs whitespace-pre-wrap" : ""}`}>
        {text}
      </p>
    </button>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
