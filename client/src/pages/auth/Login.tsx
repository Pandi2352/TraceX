import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, Shield } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import TraceXLoader from "../../components/ui/TraceXLoader";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showLoader, setShowLoader] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      if (data.data?.requirePasswordChange || data.requirePasswordChange) {
        const userData = data.data?.user || data.user;
        const accessToken = data.data?.accessToken || data.accessToken;
        login(accessToken, { ...userData, mustChangePassword: true });
        navigate("/change-password", { replace: true });
        return;
      }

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
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-[480px] bg-accent flex-col justify-between p-10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-white/20 flex items-center justify-center">
            <Shield size={16} className="text-white" />
          </div>
          <span className="text-lg font-bold text-white tracking-tight">TraceX</span>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white leading-snug mb-3">
            Track bugs.<br />Ship faster.
          </h2>
          <p className="text-sm text-white/70 leading-relaxed">
            Project-wise bug tracking with module-level precision. Manage priorities, assign teams, and resolve issues — all in one place.
          </p>
        </div>
        <p className="text-xs text-white/40">TraceX v1.0 · Built for teams that ship</p>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-[380px]">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="w-8 h-8 rounded-md bg-accent flex items-center justify-center">
              <Shield size={16} className="text-white" />
            </div>
            <span className="text-lg font-bold text-text-primary tracking-tight">TraceX</span>
          </div>

          <h1 className="text-xl font-bold text-text-primary mb-1">Welcome back</h1>
          <p className="text-sm text-text-secondary mb-6">Sign in to your account to continue.</p>

          {error && (
            <div className="mb-4 p-3 bg-warning/10 border border-warning/20 rounded-md">
              <p className="text-xs text-warning font-medium">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Email</label>
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-md bg-white border border-border text-sm focus-within:border-accent transition-colors">
                <Mail size={14} className="text-text-muted shrink-0" />
                <input
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-text-primary placeholder:text-text-muted"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary">Password</label>
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-md bg-white border border-border text-sm focus-within:border-accent transition-colors">
                <Lock size={14} className="text-text-muted shrink-0" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-border accent-accent cursor-pointer"
                />
                <span className="text-xs text-text-secondary">Remember me</span>
              </label>
              <Link to="/forgot-password" className="text-xs text-accent hover:underline cursor-pointer">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150 disabled:opacity-70"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
