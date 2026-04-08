import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Bug,
  CheckCircle2,
  MessageSquare,
  FolderKanban,
  UserPlus,
  Zap,
  Check,
  CheckCheck,
  Trash2,
} from "lucide-react";
import Loader from "../components/ui/Loader";
import ErrorBanner from "../components/ui/ErrorBanner";
import Pagination from "../components/ui/Pagination";
import { api, ApiError } from "../lib/api";

interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  data?: { bugId?: string; bugKey?: string; projectId?: string; projectName?: string };
  actor?: { _id: string; name: string };
  read: boolean;
  createdAt: string;
}

type FilterTab = "all" | "unread" | "read";

const typeIcons: Record<string, { icon: React.ReactNode; className: string }> = {
  bug_assigned: { icon: <Bug size={15} />, className: "bg-warning/10 text-warning" },
  status_change: { icon: <Zap size={15} />, className: "bg-accent/10 text-accent" },
  remark: { icon: <MessageSquare size={15} />, className: "bg-accent/10 text-accent" },
  project_added: { icon: <FolderKanban size={15} />, className: "bg-success/10 text-success" },
  member_added: { icon: <UserPlus size={15} />, className: "bg-success/10 text-success" },
};

const defaultIcon = { icon: <Bell size={15} />, className: "bg-surface-3 text-text-muted" };

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export default function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<FilterTab>("all");
  const [unreadCount, setUnreadCount] = useState(0);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchNotifications = useCallback(async () => {
    try {
      setError("");
      const params: Record<string, string> = { page: page.toString(), limit: "15" };
      if (filter === "unread") params.read = "false";
      if (filter === "read") params.read = "true";

      const data = await api.getNotifications(params);
      setNotifications(data.items || []);
      setUnreadCount(data.unreadCount || 0);
      if (data.pagination) {
        setTotal(data.pagination.total);
        setTotalPages(data.pagination.totalPages);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, [filter, page]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  async function handleMarkRead(id: string) {
    try { await api.markNotificationRead(id); fetchNotifications(); } catch { /* silent */ }
  }

  async function handleMarkAllRead() {
    try { await api.markAllNotificationsRead(); fetchNotifications(); } catch { /* silent */ }
  }

  async function handleDelete(id: string) {
    try { await api.deleteNotification(id); fetchNotifications(); } catch { /* silent */ }
  }

  function handleClick(notif: Notification) {
    if (!notif.read) handleMarkRead(notif._id);
    if (notif.data?.projectId && notif.data?.bugId) {
      navigate(`/projects/${notif.data.projectId}/bugs`);
    } else if (notif.data?.projectId) {
      navigate(`/projects/${notif.data.projectId}/bugs`);
    }
  }

  if (loading) return <Loader fullPage text="Loading notifications..." />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Notifications</h1>
          <p className="text-sm text-text-secondary mt-0.5">
            {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"} · {total} total
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={handleMarkAllRead} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer text-sm text-text-secondary border border-border hover:bg-surface-3/60 transition-colors duration-150">
            <CheckCheck size={14} /> Mark all as read
          </button>
        )}
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchNotifications} />}

      {/* Filter tabs */}
      <div className="flex items-center gap-1 bg-surface-2 border border-border rounded-md p-1 w-fit">
        {([
          { id: "all" as const, label: "All" },
          { id: "unread" as const, label: `Unread (${unreadCount})` },
          { id: "read" as const, label: "Read" },
        ]).map((tab) => (
          <button
            key={tab.id}
            onClick={() => { setFilter(tab.id); setPage(1); }}
            className={`px-3 py-1.5 rounded-md cursor-pointer text-xs font-medium transition-colors duration-150 ${
              filter === tab.id ? "bg-accent text-white" : "text-text-secondary hover:text-text-primary"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      {notifications.length === 0 ? (
        <div className="rounded-md bg-surface-2 border border-border py-12 text-center">
          <Bell size={28} className="mx-auto mb-2 text-text-muted/50" />
          <p className="text-sm text-text-muted">{filter === "unread" ? "No unread notifications" : filter === "read" ? "No read notifications" : "No notifications yet"}</p>
        </div>
      ) : (
        <div className="rounded-md border border-border overflow-hidden">
          {notifications.map((notif, i) => {
            const config = typeIcons[notif.type] || defaultIcon;
            return (
              <div
                key={notif._id}
                onClick={() => handleClick(notif)}
                className={`flex items-start gap-3 px-5 py-4 cursor-pointer transition-colors duration-100 ${
                  i < notifications.length - 1 ? "border-b border-border" : ""
                } ${notif.read ? "bg-white hover:bg-surface-3/30" : "bg-accent/[0.03] hover:bg-accent/[0.06]"}`}
              >
                <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${config.className}`}>
                  {config.icon}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className={`text-sm ${notif.read ? "text-text-secondary" : "text-text-primary font-medium"}`}>
                      {notif.title}
                    </p>
                    {!notif.read && <span className="w-2 h-2 rounded-full bg-accent shrink-0" />}
                  </div>
                  <p className="text-xs text-text-muted mt-0.5">{notif.message}</p>
                  <div className="flex items-center gap-3 mt-1.5 text-[11px] text-text-muted">
                    {notif.data?.projectName && <span className="text-accent font-medium">{notif.data.projectName}</span>}
                    {notif.actor && <span>by {notif.actor.name}</span>}
                    <span>{timeAgo(notif.createdAt)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  {!notif.read && (
                    <button onClick={() => handleMarkRead(notif._id)} className="flex items-center justify-center w-7 h-7 cursor-pointer text-text-muted hover:text-success transition-colors" title="Mark as read">
                      <Check size={14} />
                    </button>
                  )}
                  <button onClick={() => handleDelete(notif._id)} className="flex items-center justify-center w-7 h-7 cursor-pointer text-text-muted hover:text-error transition-colors" title="Delete">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
    </div>
  );
}
