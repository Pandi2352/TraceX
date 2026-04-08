import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bug,
  FolderKanban,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Eye,
  TrendingUp,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
  AreaChart, Area, CartesianGrid, Legend,
} from "recharts";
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

const priorityColors: Record<string, string> = { P0: C.coral, P1: C.warning, P2: C.accent, P3: C.slate };

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetch = useCallback(async () => {
    try {
      setError("");
      const result = await api.getDashboard();
      setData(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load dashboard");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  if (loading) return <Loader fullPage text="Loading dashboard..." />;
  if (error) return <div className="py-12"><ErrorBanner message={error} onRetry={fetch} /></div>;
  if (!data) return null;

  const s = data.summary;
  const resolved = s.complete + s.closed;
  const resolvedRate = s.totalBugs > 0 ? Math.round((resolved / s.totalBugs) * 100) : 0;

  const statusPieData = [
    { name: "Todo", value: s.todo, color: C.slate },
    { name: "In Progress", value: s.inProgress, color: C.warning },
    { name: "In Review", value: s.inReview, color: C.accent },
    { name: "Complete", value: s.complete, color: C.success },
    { name: "Closed", value: s.closed, color: C.surface4 },
  ].filter((d) => d.value > 0);

  const priorityData = data.priority.sort((a: any, b: any) => {
    const order = ["P0", "P1", "P2", "P3"];
    return order.indexOf(a.priority) - order.indexOf(b.priority);
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Dashboard</h1>
        <p className="text-sm text-text-secondary mt-1">Overview of your workspace activity and bug metrics.</p>
      </div>

      {/* Stat cards — 2 rows */}
      <div className="grid grid-cols-5 gap-3">
        {[
          { label: "Total Bugs", value: s.totalBugs, icon: <Bug size={14} />, color: "text-text-primary" },
          { label: "Todo", value: s.todo, icon: <AlertTriangle size={14} />, color: "text-text-secondary" },
          { label: "In Progress", value: s.inProgress, icon: <Clock size={14} />, color: "text-warning" },
          { label: "In Review", value: s.inReview, icon: <Eye size={14} />, color: "text-accent" },
          { label: "Resolved", value: resolved, icon: <CheckCircle2 size={14} />, color: "text-success" },
        ].map((c) => (
          <div key={c.label} className="rounded-md bg-surface-2 border border-border p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-text-muted">{c.icon}</span>
              <span className="text-[10px] font-medium text-text-muted uppercase tracking-wide">{c.label}</span>
            </div>
            <p className={`text-2xl font-bold ${c.color}`}>{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-4 gap-3">
        <div className="rounded-md bg-surface-2 border border-border p-4">
          <div className="flex items-center gap-2 mb-2"><FolderKanban size={14} className="text-text-muted" /><span className="text-[10px] font-medium text-text-muted uppercase tracking-wide">Projects</span></div>
          <p className="text-2xl font-bold text-accent">{s.totalProjects}</p>
        </div>
        <div className="rounded-md bg-surface-2 border border-border p-4">
          <div className="flex items-center gap-2 mb-2"><Users size={14} className="text-text-muted" /><span className="text-[10px] font-medium text-text-muted uppercase tracking-wide">Team Members</span></div>
          <p className="text-2xl font-bold text-accent">{s.totalMembers}</p>
        </div>
        <div className="rounded-md bg-surface-2 border border-border p-4">
          <div className="flex items-center gap-2 mb-2"><Bug size={14} className="text-text-muted" /><span className="text-[10px] font-medium text-text-muted uppercase tracking-wide">My Open</span></div>
          <p className="text-2xl font-bold text-warning">{s.myOpen}</p>
        </div>
        <div className="rounded-md bg-surface-2 border border-border p-4">
          <div className="flex items-center gap-2 mb-2"><TrendingUp size={14} className="text-text-muted" /><span className="text-[10px] font-medium text-text-muted uppercase tracking-wide">Resolution Rate</span></div>
          <p className="text-2xl font-bold text-success">{resolvedRate}%</p>
        </div>
      </div>

      {/* Row 1: Bugs by Project + Status Distribution */}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 rounded-md bg-surface-2 border border-border p-5">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-4">Bugs by Project</h3>
          {data.bugsByProject.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.bugsByProject} barGap={2} barSize={14}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
                  <XAxis dataKey="key" tick={{ fontSize: 11, fill: C.textMuted }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: C.textMuted }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="open" name="Open" fill={C.coral} radius={[2, 2, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved" fill={C.success} radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              <div className="flex items-center gap-4 mt-2 text-[10px] text-text-muted">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: C.coral }} /> Open</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: C.success }} /> Resolved</span>
              </div>
            </>
          ) : <p className="text-xs text-text-muted py-8 text-center">No bug data yet</p>}
        </div>

        <div className="rounded-md bg-surface-2 border border-border p-5">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-4">Status Distribution</h3>
          {statusPieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value">
                    {statusPieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-[10px] text-text-muted">
                {statusPieData.map((d) => (
                  <span key={d.name} className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: d.color }} />{d.name} ({d.value})</span>
                ))}
              </div>
            </>
          ) : <p className="text-xs text-text-muted py-8 text-center">No bugs yet</p>}
        </div>
      </div>

      {/* Row 2: Priority + Trend */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-md bg-surface-2 border border-border p-5">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-4">Priority Breakdown</h3>
          {priorityData.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={priorityData} layout="vertical" barSize={16}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: C.textMuted }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="priority" tick={{ fontSize: 12, fill: C.textMuted, fontWeight: 600 }} axisLine={false} tickLine={false} width={30} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="count" name="Bugs" radius={[0, 3, 3, 0]}>
                  {priorityData.map((entry: any) => <Cell key={entry.priority} fill={priorityColors[entry.priority] || C.slate} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-xs text-text-muted py-8 text-center">No data</p>}
        </div>

        <div className="rounded-md bg-surface-2 border border-border p-5">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-4">Bug Trend (Weekly)</h3>
          {data.trend.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={data.trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border} />
                  <XAxis dataKey="week" tick={{ fontSize: 10, fill: C.textMuted }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: C.textMuted }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip {...tooltipStyle} />
                  <Area type="monotone" dataKey="opened" name="Opened" stroke={C.coral} fill={C.coral} fillOpacity={0.1} strokeWidth={2} />
                  <Area type="monotone" dataKey="closed" name="Closed" stroke={C.success} fill={C.success} fillOpacity={0.1} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
              <div className="flex items-center gap-4 mt-2 text-[10px] text-text-muted">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: C.coral }} /> Opened</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: C.success }} /> Closed</span>
              </div>
            </>
          ) : <p className="text-xs text-text-muted py-8 text-center">No trend data yet</p>}
        </div>
      </div>

      {/* Row 3: Source + Team Workload */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-md bg-surface-2 border border-border p-5">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-4">Bugs by Source</h3>
          {data.bugsBySource.length > 0 ? (
            <div className="space-y-2.5">
              {data.bugsBySource.map((d: any) => {
                const pct = s.totalBugs > 0 ? Math.round((d.count / s.totalBugs) * 100) : 0;
                return (
                  <div key={d.name} className="flex items-center gap-3">
                    <span className="text-xs text-text-primary w-[65px] capitalize">{d.name}</span>
                    <div className="flex-1 h-2 bg-surface-3 rounded-md overflow-hidden">
                      <div className="h-full rounded-md" style={{ width: `${pct}%`, backgroundColor: sourceColors[d.name] || C.slate }} />
                    </div>
                    <span className="text-xs text-text-secondary tabular-nums w-[42px] text-right">{d.count} ({pct}%)</span>
                  </div>
                );
              })}
            </div>
          ) : <p className="text-xs text-text-muted py-8 text-center">No data</p>}
        </div>

        <div className="col-span-2 rounded-md bg-surface-2 border border-border p-5">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-4">Team Workload</h3>
          {data.teamWorkload.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.teamWorkload} barGap={2} barSize={16}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: C.textMuted }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: C.textMuted }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip {...tooltipStyle} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px", color: C.textMuted }} />
                  <Bar dataKey="open" name="Open" fill={C.coral} radius={[2, 2, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved" fill={C.success} radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </>
          ) : <p className="text-xs text-text-muted py-8 text-center">No assignments yet</p>}
        </div>
      </div>

      {/* Row 4: Projects overview table */}
      {data.bugsByProject.length > 0 && (
        <div className="rounded-md bg-surface-2 border border-border p-5">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-4">Projects Overview</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="pb-2 text-xs font-medium text-text-muted">Project</th>
                <th className="pb-2 text-xs font-medium text-text-muted text-right">Open</th>
                <th className="pb-2 text-xs font-medium text-text-muted text-right">Resolved</th>
                <th className="pb-2 text-xs font-medium text-text-muted text-right">Total</th>
                <th className="pb-2 text-xs font-medium text-text-muted text-right">Rate</th>
              </tr>
            </thead>
            <tbody>
              {data.bugsByProject.map((p: any) => {
                const rate = p.total > 0 ? Math.round((p.resolved / p.total) * 100) : 0;
                return (
                  <tr key={p._id} onClick={() => navigate(`/projects/${p._id}/bugs`)} className="border-b border-border last:border-b-0 hover:bg-surface-3/30 cursor-pointer transition-colors">
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color || C.accent }} />
                        <span className="text-sm text-text-primary font-medium">{p.name}</span>
                        <span className="text-[10px] text-text-muted font-mono">{p.key}</span>
                      </div>
                    </td>
                    <td className="py-2.5 text-right"><span className="text-xs tabular-nums" style={{ color: C.coral }}>{p.open}</span></td>
                    <td className="py-2.5 text-right"><span className="text-xs text-success tabular-nums">{p.resolved}</span></td>
                    <td className="py-2.5 text-right"><span className="text-xs text-text-secondary tabular-nums font-medium">{p.total}</span></td>
                    <td className="py-2.5 text-right"><span className={`text-xs tabular-nums ${rate >= 50 ? "text-success" : "text-text-muted"}`}>{rate}%</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
