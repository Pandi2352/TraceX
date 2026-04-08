import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, Shield, ArrowLeft, CheckCircle2 } from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to send reset link");
      }

      setSubmitted(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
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
              Check your<br />inbox.
            </h2>
            <p className="text-sm text-white/70 leading-relaxed">
              We've sent password reset instructions to your email. Follow the link to set a new password.
            </p>
          </div>
          <p className="text-xs text-white/40">TraceX v1.0</p>
        </div>

        <div className="flex-1 flex items-center justify-center px-6">
          <div className="w-full max-w-[380px] text-center">
            <div className="w-14 h-14 rounded-md bg-success/10 flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 size={28} className="text-success" />
            </div>
            <h1 className="text-xl font-bold text-text-primary mb-2">Email sent</h1>
            <p className="text-sm text-text-secondary mb-1">
              We've sent a password reset link to
            </p>
            <p className="text-sm font-medium text-text-primary mb-6">{email}</p>
            <p className="text-xs text-text-muted mb-6">
              Didn't receive it? Check your spam folder or{" "}
              <button onClick={() => setSubmitted(false)} className="text-accent hover:underline cursor-pointer">try again</button>.
            </p>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150"
            >
              <ArrowLeft size={14} /> Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    );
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
            Forgot your<br />password?
          </h2>
          <p className="text-sm text-white/70 leading-relaxed">
            No worries. Enter your email and we'll send you instructions to reset your password and get back on track.
          </p>
        </div>
        <p className="text-xs text-white/40">TraceX v1.0</p>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-[380px]">
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="w-8 h-8 rounded-md bg-accent flex items-center justify-center">
              <Shield size={16} className="text-white" />
            </div>
            <span className="text-lg font-bold text-text-primary tracking-tight">TraceX</span>
          </div>

          <h1 className="text-xl font-bold text-text-primary mb-1">Reset password</h1>
          <p className="text-sm text-text-secondary mb-6">Enter your email and we'll send a reset link.</p>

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

            <button
              type="submit"
              disabled={loading || !email}
              className="w-full py-2.5 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150 disabled:opacity-70"
            >
              {loading ? "Sending..." : "Send Reset Link"}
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
