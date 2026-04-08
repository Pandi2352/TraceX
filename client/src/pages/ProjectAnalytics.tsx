import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import {
  Bug,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  XCircle,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
  AreaChart, Area, CartesianGrid,
} from "recharts";
import Breadcrumb from "../components/ui/Breadcrumb";
import Loader from "../components/ui/Loader";
import ErrorBanner from "../components/ui/ErrorBanner";
import { api, ApiError } from "../lib/api";

const C = {
  accent: "#1E5185",
  accentLight: "#3B7ABF",
  coral: "#E07850",
  warning: "#D88B07",
  success: "#1B9C4F",
  teal: "#2A9D8F",
  slate: "#64748B",
  textMuted: "#8B909A",
  border: "#DADDE2",
  surface4: "#D5D9E0",
};

const tooltipStyle = {
  contentStyle: { background: "#fff", border: `1px solid ${C.border}`, borderRadius: "6px", fontSize: "12px", padding: "8px 12px" },
};

const sourceColors: Record<string, string> = {
  backend: C.accent, frontend: C.teal, api: C.coral, database: C.success, devops: C.warning, design: C.accentLight, other: C.slate,
};

export default function ProjectAnalytics() {
  const { projectId } = useParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = useCallback(async () => {
    if (!projectId) return;
    try {
      setError("");
      const result = await api.getProjectAnalytics(projectId);
      setData(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);

  if (loading) return <Loader fullPage text="Loading analytics..." />;
  if (error) return <div className="py-12"><ErrorBanner message={error} onRetry={fetchAnalytics} /></div>;
  if (!data) return null;

  const { project, summary, priority, bySource, byAssignee, byTag, weeklyTrend } = data;
  const openCount = summary.todo + summary.inProgress + summary.inReview;

  const statusPieData = [
    { name: "Todo", value: summary.todo, color: C.slate },
    { name: "In Progress", value: summary.inProgress, color: C.warning },
    { name: "In Review", value: summary.inReview, color: C.accent },
    { name: "Complete", value: summary.complete, color: C.success },
    { name: "Closed", value: summary.closed, color: C.surface4 },
  ].filter((d) => d.value > 0);

  const priorityData = [
    { priority: "P0", count: priority.P0 },
    { priority: "P1", count: priority.P1 },
    { priority: "P2", count: priority.P2 },
    { priority: "P3", count: priority.P3 },
  ];
  const priorityColors: Record<string, string> = { P0: C.coral, P1: C.warning, P2: C.accent, P3: C.slate };

  return (
    <div className="space-y-6">
      <Breadcrumb items={[
        { label: "Projects", path: "/projects" },
        { label: project.name, path: `/projects/${projectId}/bugs` },
        { label: "Analytics" },
      ]} />

      <div>
        <h1 className="text-xl font-bold text-text-primary">{project.name} — Analytics</h1>
        <p className="text-sm text-text-secondary mt-0.5">Bug tracking metrics and team performance</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-6 gap-3">
        {[
          { label: "Total", value: summary.total, icon: <Bug size={14} />, color: "text-text-primary" },
          { label: "Todo", value: summary.todo, icon: <AlertTriangle size={14} />, color: "text-text-secondary" },
          { label: "In Progress", value: summary.inProgress, icon: <Clock size={14} />, color: "text-warning" },
          { label: "In Review", value: summary.inReview, icon: <Eye size={14} />, color: "text-accent" },
          { label: "Complete", value: summary.complete, icon: <CheckCircle2 size={14} />, color: "text-success" },
          { label: "Closed", value: summary.closed, icon: <XCircle size={14} />, color: "text-text-muted" },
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

      {/* Row 1: Resolution rate + Status pie */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-md bg-surface-2 border border-border p-5">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-4">Resolution Rate</h3>
          <div className="flex items-end gap-4">
            <div>
              <p className="text-4xl font-bold text-text-primary">{summary.resolvedRate}%</p>
              <p className="text-xs text-text-muted mt-1">{summary.complete + summary.closed} of {summary.total} resolved</p>
            </div>
            <div className="flex-1">
              <div className="h-3 bg-surface-3 rounded-md overflow-hidden">
                <div className="h-full rounded-md transition-all" style={{ width: `${summary.resolvedRate}%`, backgroundColor: C.success }} />
              </div>
              <div className="flex items-center justify-between mt-2 text-xs text-text-muted">
                <span className="flex items-center gap-1">
                  {summary.resolvedRate >= 50 ? <TrendingUp size={12} className="text-success" /> : <AlertTriangle size={12} style={{ color: C.coral }} />}
                  {openCount} open
                </span>
                <span>{summary.complete + summary.closed} resolved</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-4 text-xs text-text-muted">
            <span className="flex items-center gap-1"><Users size={12} /> {summary.membersCount} members</span>
          </div>
        </div>

        <div className="rounded-md bg-surface-2 border border-border p-5">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-4">Status Distribution</h3>
          {statusPieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                    {statusPieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-[10px] text-text-muted">
                {statusPieData.map((s) => (
                  <span key={s.name} className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />{s.name} ({s.value})
                  </span>
                ))}
              </div>
            </>
          ) : (
            <p className="text-xs text-text-muted py-8 text-center">No bugs yet</p>
          )}
        </div>
      </div>

      {/* Row 2: Priority + Weekly trend */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-md bg-surface-2 border border-border p-5">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-4">Priority Breakdown</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={priorityData} layout="vertical" barSize={16}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border} horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: C.textMuted }} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="priority" tick={{ fontSize: 12, fill: C.textMuted, fontWeight: 600 }} axisLine={false} tickLine={false} width={30} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="count" name="Bugs" radius={[0, 3, 3, 0]}>
                {priorityData.map((entry) => <Cell key={entry.priority} fill={priorityColors[entry.priority]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-md bg-surface-2 border border-border p-5">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-4">Bugs Created (Weekly)</h3>
          {weeklyTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={weeklyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border} />
                <XAxis dataKey="week" tick={{ fontSize: 10, fill: C.textMuted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: C.textMuted }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip {...tooltipStyle} />
                <Area type="monotone" dataKey="count" name="Bugs" stroke={C.accent} fill={C.accent} fillOpacity={0.1} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-xs text-text-muted py-8 text-center">No trend data yet</p>
          )}
        </div>
      </div>

      {/* Row 3: Source + Team workload */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-md bg-surface-2 border border-border p-5">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-4">Bugs by Source</h3>
          {bySource.length > 0 ? (
            <div className="space-y-2.5">
              {bySource.map((s: any) => {
                const pct = summary.total > 0 ? Math.round((s.count / summary.total) * 100) : 0;
                return (
                  <div key={s.name} className="flex items-center gap-3">
                    <span className="text-xs text-text-primary w-[70px] capitalize">{s.name}</span>
                    <div className="flex-1 h-2 bg-surface-3 rounded-md overflow-hidden">
                      <div className="h-full rounded-md" style={{ width: `${pct}%`, backgroundColor: sourceColors[s.name] || C.slate }} />
                    </div>
                    <span className="text-xs text-text-secondary tabular-nums w-[45px] text-right">{s.count} ({pct}%)</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-text-muted py-8 text-center">No data</p>
          )}
        </div>

        <div className="col-span-2 rounded-md bg-surface-2 border border-border p-5">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-4">Team Workload</h3>
          {byAssignee.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={byAssignee} barGap={2} barSize={16}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: C.textMuted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: C.textMuted }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="open" name="Open" fill={C.coral} radius={[2, 2, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill={C.success} radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-xs text-text-muted py-8 text-center">No assignments yet</p>
          )}
          <div className="flex items-center gap-4 mt-2 text-[10px] text-text-muted">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: C.coral }} /> Open</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: C.success }} /> Resolved</span>
          </div>
        </div>
      </div>

      {/* Tags */}
      {byTag.length > 0 && (
        <div className="rounded-md bg-surface-2 border border-border p-5">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-3">Top Tags</h3>
          <div className="flex flex-wrap gap-2">
            {byTag.map((t: any) => (
              <span key={t.tag} className="text-xs px-2.5 py-1 rounded-md bg-surface-1 border border-border text-text-secondary font-medium">
                {t.tag} <span className="text-text-muted ml-1">({t.count})</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
