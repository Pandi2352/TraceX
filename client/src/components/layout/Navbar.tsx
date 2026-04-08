import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Search, Plus, PanelLeft, User, Settings, LogOut } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { api } from "../../lib/api";

interface NavbarProps {
  onToggleSidebar: () => void;
}

export default function Navbar({ onToggleSidebar }: NavbarProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [profileMenu, setProfileMenu] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    api.getUnreadCount().then((data) => setUnreadCount(data.count || 0)).catch(() => {});
    const interval = setInterval(() => {
      api.getUnreadCount().then((data) => setUnreadCount(data.count || 0)).catch(() => {});
    }, 30000);
    return () => clearInterval(interval);
  }, []);
  const menuRef = useRef<HTMLDivElement>(null);

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // Logout even if API fails
    }
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="sticky top-0 z-30 h-14 flex items-center justify-between px-6 bg-surface-2 border-b border-border">
      {/* Left: toggle */}
      <div className="flex items-center">
        <button
          onClick={onToggleSidebar}
          className="flex items-center justify-center w-8 h-8 cursor-pointer text-text-muted hover:bg-surface-3/60 hover:text-text-primary transition-colors duration-150"
          title="Toggle sidebar"
        >
          <PanelLeft size={18} />
        </button>
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-1">
        <button
          className="flex items-center gap-2 px-3 py-1.5 cursor-pointer text-text-muted hover:bg-surface-3/60 hover:text-text-secondary transition-colors duration-150 text-sm"
          title="Search (⌘K)"
        >
          <Search size={15} />
        </button>

        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150">
          <Plus size={14} />
          <span>New Bug</span>
        </button>

        <button
          onClick={() => navigate("/notifications")}
          className="relative flex items-center justify-center w-8 h-8 cursor-pointer text-text-muted hover:bg-surface-3/60 hover:text-text-secondary transition-colors duration-150 ml-1"
          title="Notifications"
        >
          <Bell size={16} />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full bg-error text-white text-[9px] font-bold">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        {/* Profile dropdown */}
        <div
          ref={menuRef}
          className="relative ml-2"
          onBlur={(e) => {
            if (!menuRef.current?.contains(e.relatedTarget as Node)) {
              setProfileMenu(false);
            }
          }}
        >
          <button
            onClick={() => setProfileMenu(!profileMenu)}
            className="w-8 h-8 cursor-pointer bg-accent text-white rounded-md hover:bg-accent-hover transition-colors duration-150 flex items-center justify-center text-xs font-semibold uppercase"
          >
            {user?.name?.[0] || "U"}
          </button>

          {profileMenu && (
            <div className="absolute right-0 top-10 z-50 w-56 py-1 rounded-md bg-surface-2 border border-border">
              {/* User info */}
              <div className="px-4 py-3 border-b border-border">
                <p className="text-sm font-medium text-text-primary">{user?.name}</p>
                <p className="text-xs text-text-muted">{user?.email}</p>
              </div>

              <button
                onClick={() => { setProfileMenu(false); navigate("/profile"); }}
                className="w-full flex items-center gap-2 px-4 py-2 cursor-pointer text-xs text-text-secondary hover:bg-surface-3/60 hover:text-text-primary transition-colors"
              >
                <User size={13} /> My Profile
              </button>
              <button
                onClick={() => { setProfileMenu(false); navigate("/settings"); }}
                className="w-full flex items-center gap-2 px-4 py-2 cursor-pointer text-xs text-text-secondary hover:bg-surface-3/60 hover:text-text-primary transition-colors"
              >
                <Settings size={13} /> Settings
              </button>

              <div className="my-1 border-t border-border" />

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-4 py-2 cursor-pointer text-xs text-error hover:bg-error/5 transition-colors"
              >
                <LogOut size={13} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
