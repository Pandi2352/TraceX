import { useState, useEffect } from "react";
import {
  Plus,
  ArrowRight,
  UserPlus,
  UserMinus,
  AlertTriangle,
  Clock,
  MessageSquare,
  Zap,
} from "lucide-react";
import Modal from "./Modal";
import Loader from "./Loader";
import { api } from "../../lib/api";

interface Activity {
  _id: string;
  action: string;
  field?: string;
  oldValue?: string;
  newValue?: string;
  actor: { _id: string; name: string; email: string };
  createdAt: string;
}

interface BugTimelineProps {
  open: boolean;
  onClose: () => void;
  bugId: string;
  bugKey: string;
  bugTitle: string;
}

const statusColors: Record<string, string> = {
  todo: "bg-surface-3 text-text-secondary",
  in_progress: "bg-warning/10 text-warning",
  in_review: "bg-accent/10 text-accent",
  complete: "bg-success/10 text-success",
  closed: "bg-surface-3 text-text-muted",
};

const priorityColors: Record<string, string> = {
  P0: "bg-error/10 text-error",
  P1: "bg-warning/10 text-warning",
  P2: "bg-accent/10 text-accent",
  P3: "bg-surface-3 text-text-muted",
};

function getActionIcon(action: string, field?: string) {
  if (action === "created") return <Plus size={14} className="text-success" />;
  if (action === "assigned") return <UserPlus size={14} className="text-accent" />;
  if (action === "unassigned") return <UserMinus size={14} className="text-warning" />;
  if (action === "remark") return <MessageSquare size={14} className="text-accent" />;
  if (field === "status") return <Zap size={14} className="text-accent" />;
  if (field === "priority") return <AlertTriangle size={14} className="text-warning" />;
  return <Clock size={14} className="text-text-muted" />;
}

function getActionLabel(a: Activity) {
  if (a.action === "created") return "Bug created";
  if (a.action === "assigned") return `Assigned to ${a.newValue}`;
  if (a.action === "unassigned") return `Unassigned ${a.oldValue}`;
  if (a.action === "changed" && a.field === "status") return "Status changed";
  if (a.action === "changed" && a.field === "priority") return "Priority changed";
  if (a.action === "changed" && a.field === "source") return "Source changed";
  if (a.action === "changed" && a.field === "title") return "Title updated";
  if (a.action === "remark") return "Remark added";
  return `${a.field || "Bug"} updated`;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  let relative = "";
  if (diffMins < 1) relative = "Just now";
  else if (diffMins < 60) relative = `${diffMins}m ago`;
  else if (diffHours < 24) relative = `${diffHours}h ago`;
  else if (diffDays < 7) relative = `${diffDays}d ago`;
  else relative = d.toLocaleDateString();

  const full = d.toLocaleString("en-US", {
    weekday: "short", month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });

  return { relative, full };
}

function ValueBadge({ value, field }: { value: string; field?: string }) {
  if (field === "status") {
    const label = value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    return <span className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${statusColors[value] || "bg-surface-3 text-text-muted"}`}>{label}</span>;
  }
  if (field === "priority") {
    return <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${priorityColors[value] || "bg-surface-3 text-text-muted"}`}>{value}</span>;
  }
  return <span className="text-xs text-text-primary font-medium">{value}</span>;
}

export default function BugTimeline({ open, onClose, bugId, bugKey, bugTitle }: BugTimelineProps) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!open || !bugId) return;
    setLoading(true);
    api.getBugActivities(bugId)
      .then((data) => setActivities(data))
      .catch(() => setActivities([]))
      .finally(() => setLoading(false));
  }, [open, bugId]);

  return (
    <Modal open={open} onClose={onClose} title="Bug Activity Timeline" size="full">
      <div className="min-h-[500px]">
        {/* Bug header */}
        <div className="flex items-center gap-3 pb-4 mb-4 border-b border-border">
          <span className="font-mono text-xs text-text-muted bg-surface-1 border border-border px-2 py-0.5 rounded-md">{bugKey}</span>
          <h3 className="text-sm font-semibold text-text-primary">{bugTitle}</h3>
        </div>

        {loading ? (
          <Loader text="Loading activity..." />
        ) : activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Clock size={32} className="text-text-muted/30 mb-3" />
            <p className="text-sm text-text-muted">No activity recorded yet</p>
            <p className="text-xs text-text-muted mt-1">Changes to this bug will appear here</p>
          </div>
        ) : (
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-[19px] top-0 bottom-0 w-px bg-border" />

            <div className="space-y-0">
              {activities.map((a, i) => {
                const { relative, full } = formatDate(a.createdAt);
                const isFirst = i === 0;

                return (
                  <div key={a._id} className={`relative flex gap-4 py-4 ${isFirst ? "" : ""}`}>
                    {/* Timeline dot */}
                    <div className="relative z-10 w-10 flex items-center justify-center shrink-0">
                      <div className={`w-10 h-10 rounded-md flex items-center justify-center ${
                        a.action === "created" ? "bg-success/10" :
                        a.action === "assigned" ? "bg-accent/10" :
                        a.action === "unassigned" ? "bg-warning/10" :
                        a.action === "remark" ? "bg-accent/10" :
                        a.field === "status" ? "bg-accent/10" :
                        a.field === "priority" ? "bg-warning/10" :
                        "bg-surface-1"
                      } border border-border`}>
                        {getActionIcon(a.action, a.field)}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 pt-1">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-medium text-text-primary">{getActionLabel(a)}</p>

                          {/* Value change */}
                          {a.action === "changed" && a.oldValue && a.newValue && (
                            <div className="flex items-center gap-2 mt-1.5">
                              <ValueBadge value={a.oldValue} field={a.field} />
                              <ArrowRight size={12} className="text-text-muted" />
                              <ValueBadge value={a.newValue} field={a.field} />
                            </div>
                          )}

                          {a.action === "created" && (
                            <p className="text-xs text-text-muted mt-1">"{a.newValue}"</p>
                          )}

                          {a.action === "remark" && a.newValue && (
                            <div className="mt-1.5 bg-surface-1 border border-border rounded-md px-3 py-2">
                              <p className="text-xs text-text-secondary leading-relaxed">"{a.newValue}"</p>
                            </div>
                          )}

                          {/* Actor */}
                          <p className="text-xs text-text-muted mt-1.5">
                            by <span className="text-text-secondary font-medium">{a.actor?.name || "Unknown"}</span>
                          </p>
                        </div>

                        {/* Time */}
                        <div className="text-right shrink-0">
                          <p className="text-xs font-medium text-text-secondary">{relative}</p>
                          <p className="text-[10px] text-text-muted mt-0.5">{full}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
