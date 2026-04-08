import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  Bug,
  Users,
  Settings,
  Shield,
  ScrollText,
  Search,
  Bell,
} from "lucide-react";

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const navigation: NavGroup[] = [
  {
    title: "Workspace",
    items: [
      { label: "Dashboard", path: "/dashboard", icon: <LayoutDashboard size={18} /> },
      { label: "Projects", path: "/projects", icon: <FolderKanban size={18} /> },
      { label: "Bugs", path: "/bugs", icon: <Bug size={18} /> },
    ],
  },
  {
    title: "Team",
    items: [
      { label: "Members", path: "/team", icon: <Users size={18} /> },
      { label: "Notifications", path: "/notifications", icon: <Bell size={18} /> },
    ],
  },
  {
    title: "Administration",
    items: [
      { label: "Audit Logs", path: "/admin/logs", icon: <ScrollText size={18} /> },
      { label: "Settings", path: "/settings", icon: <Settings size={18} /> },
    ],
  },
];

interface SidebarProps {
  collapsed: boolean;
}

export default function Sidebar({ collapsed }: SidebarProps) {
  const location = useLocation();

  return (
    <aside
      className={`
        fixed top-0 left-0 z-40 h-screen flex flex-col
        bg-surface-2 border-r border-border
        transition-all duration-200 ease-in-out
        ${collapsed ? "w-[52px]" : "w-[220px]"}
      `}
    >
      {/* Logo */}
      <div className="flex items-center h-14 px-3 border-b border-border shrink-0">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center shrink-0">
            <Shield size={14} className="text-white" />
          </div>
          {!collapsed && (
            <span className="text-sm font-bold text-text-primary tracking-tight whitespace-nowrap">
              TraceX
            </span>
          )}
        </div>
      </div>

      {/* Quick Search */}
      {!collapsed && (
        <div className="px-3 pt-3 pb-1 shrink-0">
          <button className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md cursor-pointer bg-surface-3/60 border border-border text-text-muted text-xs hover:border-border-hover hover:text-text-secondary transition-colors duration-150">
            <Search size={13} />
            <span>Search...</span>
            <kbd className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-surface-1 border border-border font-mono">
              ⌘K
            </kbd>
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {navigation.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <p className="px-2 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                {group.title}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const isActive =
                  location.pathname === item.path ||
                  location.pathname.startsWith(item.path + "/");

                return (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      className={`
                        flex items-center gap-2.5 px-2.5 py-1.5 rounded-md cursor-pointer text-sm font-medium
                        transition-all duration-150 group
                        ${collapsed ? "justify-center" : ""}
                        ${
                          isActive
                            ? "bg-accent-muted text-accent border-l-2 border-accent"
                            : "text-text-secondary hover:bg-surface-3/60 hover:text-text-primary"
                        }
                      `}
                      title={collapsed ? item.label : undefined}
                    >
                      <span className={`shrink-0 ${isActive ? "text-accent" : "text-text-muted group-hover:text-text-secondary"}`}>
                        {item.icon}
                      </span>
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
