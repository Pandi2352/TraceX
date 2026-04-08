import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { Lock, Eye, EyeOff, Shield } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import TraceXLoader from "../../components/ui/TraceXLoader";

export default function ChangePassword() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showLoader, setShowLoader] = useState(false);
  const navigate = useNavigate();
  const { token, user, login } = useAuth();

  // If user doesn't need to change password, redirect to dashboard
  if (user && !user.mustChangePassword) {
    return <Navigate to="/dashboard" replace />;
  }

  // If not logged in at all, redirect to login
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to change password");
      }

      // Re-login with new full access token
      login(data.data.accessToken, { ...data.data.user, mustChangePassword: false });
      setShowLoader(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (showLoader) {
    return <TraceXLoader onComplete={() => navigate("/dashboard", { replace: true })} />;
  }

  return (
    <div className="min-h-screen bg-surface-1 flex">
      <div className="hidden lg:flex lg:w-[480px] bg-accent flex-col justify-between p-10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-white/20 flex items-center justify-center">
            <Shield size={16} className="text-white" />
          </div>
          <span className="text-lg font-bold text-white tracking-tight">TraceX</span>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white leading-snug mb-3">
            Update your<br />credentials.
          </h2>
          <p className="text-sm text-white/70 leading-relaxed">
            Set a new secure password to activate your account and gain full access to your workspace.
          </p>
        </div>
        <p className="text-xs text-white/40">TraceX v1.0</p>
      </div>

      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-[380px]">
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="w-8 h-8 rounded-md bg-accent flex items-center justify-center">
              <Shield size={16} className="text-white" />
            </div>
            <span className="text-lg font-bold text-text-primary tracking-tight">TraceX</span>
          </div>

          <h1 className="text-xl font-bold text-text-primary mb-1">Set New Password</h1>
          <p className="text-sm text-text-secondary mb-6">Required before you can access the system.</p>

          {error && (
            <div className="mb-4 p-3 bg-warning/10 border border-warning/20 rounded-md">
              <p className="text-xs text-warning font-medium">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Temporary Password</label>
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-md bg-white border border-border text-sm focus-within:border-accent transition-colors">
                <Lock size={14} className="text-text-muted shrink-0" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter the password from your invite email"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">New Password</label>
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-md bg-white border border-border text-sm focus-within:border-accent transition-colors">
                <Lock size={14} className="text-text-muted shrink-0" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Min 8 chars, 1 uppercase, 1 number, 1 special"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="cursor-pointer text-text-muted hover:text-text-secondary transition-colors"
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Confirm New Password</label>
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-md bg-white border border-border text-sm focus-within:border-accent transition-colors">
                <Lock size={14} className="text-text-muted shrink-0" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted"
                />
              </div>
            </div>

            {/* Password rules hint */}
            <div className="bg-surface-1 border border-border rounded-md px-3 py-2.5">
              <p className="text-[10px] font-medium text-text-muted uppercase tracking-wide mb-1.5">Password Requirements</p>
              <div className="grid grid-cols-2 gap-1 text-xs text-text-muted">
                <span className={newPassword.length >= 8 ? "text-success" : ""}>Min 8 characters</span>
                <span className={/[A-Z]/.test(newPassword) ? "text-success" : ""}>1 uppercase letter</span>
                <span className={/[0-9]/.test(newPassword) ? "text-success" : ""}>1 number</span>
                <span className={/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword) ? "text-success" : ""}>1 special character</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150 disabled:opacity-70"
            >
              {loading ? "Updating..." : "Set Password & Continue"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
