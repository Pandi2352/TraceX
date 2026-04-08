import { AlertTriangle } from "lucide-react";

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <div className="flex items-center justify-between px-4 py-3 rounded-md bg-warning/10 border border-warning/20">
      <div className="flex items-center gap-2">
        <AlertTriangle size={14} className="text-warning shrink-0" />
        <p className="text-xs text-warning font-medium">{message}</p>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="text-xs text-accent cursor-pointer hover:underline font-medium"
        >
          Retry
        </button>
      )}
    </div>
  );
}
