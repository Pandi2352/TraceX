import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center space-y-4">
        <p className="text-6xl font-black text-text-muted">404</p>
        <p className="text-text-secondary text-sm">
          This page doesn't exist or you don't have access.
        </p>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md cursor-pointer bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors duration-150"
        >
          <ArrowLeft size={14} />
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
