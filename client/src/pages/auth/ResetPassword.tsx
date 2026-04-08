import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Lock, Eye, EyeOff, Shield, ArrowLeft } from "lucide-react";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setError("Invalid or missing reset token. Please request a new link.");
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError("");

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword, confirmPassword }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to reset password");
      }

      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-surface-1 flex items-center justify-center">
        <div className="w-full max-w-[380px] p-6 text-center">
          <div className="w-14 h-14 rounded-md bg-success/10 flex items-center justify-center mx-auto mb-5">
            <Shield size={28} className="text-success" />
          </div>
          <h1 className="text-xl font-bold text-text-primary mb-2">Password Reset Successful</h1>
          <p className="text-sm text-text-secondary mb-6">
            Your password has been successfully updated. You can now log in with your new credentials.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center justify-center w-full py-2.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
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
            Reset your<br />password.
          </h2>
          <p className="text-sm text-white/70 leading-relaxed">
            Enter a new, secure password below to regain access to your TraceX account.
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
          <p className="text-sm text-text-secondary mb-6">Create a secure new password for your account.</p>

          {error && (
            <div className="mb-4 p-3 bg-warning/10 border border-warning/20 rounded-md">
              <p className="text-xs text-warning font-medium">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">New Password</label>
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-md bg-white border border-border text-sm focus-within:border-accent transition-colors">
                <Lock size={14} className="text-text-muted shrink-0" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Min 8 chars"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={!token}
                  className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted disabled:opacity-50"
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
              <label className="block text-xs font-medium text-text-secondary">Confirm Password</label>
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-md bg-white border border-border text-sm focus-within:border-accent transition-colors">
                <Lock size={14} className="text-text-muted shrink-0" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={!token}
                  className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted disabled:opacity-50"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !token}
              className="w-full py-2.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150 disabled:opacity-70 mt-4"
            >
              {loading ? "Resetting..." : "Reset Password"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/login" className="inline-flex items-center gap-1.5 text-xs text-accent hover:underline cursor-pointer">
              <ArrowLeft size={12} /> Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
