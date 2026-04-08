import { useState, useEffect } from "react";

interface TraceXLoaderProps {
  onComplete?: () => void;
  duration?: number;
}

export default function TraceXLoader({ onComplete, duration = 2000 }: TraceXLoaderProps) {
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<"trace" | "x" | "done">("trace");

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 2;
      });
    }, duration / 50);

    return () => clearInterval(interval);
  }, [duration]);

  useEffect(() => {
    if (progress >= 40 && phase === "trace") setPhase("x");
    if (progress >= 100 && phase === "x") {
      setPhase("done");
      setTimeout(() => onComplete?.(), 400);
    }
  }, [progress, phase, onComplete]);

  return (
    <div className="fixed inset-0 z-[100] bg-white flex items-center justify-center">
      <div className="flex flex-col items-center gap-6">
        {/* Logo animation */}
        <div className="relative flex items-center">
          {/* Trace text */}
          <div className="overflow-hidden">
            <span
              className="text-4xl font-black text-accent tracking-tight inline-block transition-all duration-500"
              style={{
                opacity: phase === "trace" || phase === "x" || phase === "done" ? 1 : 0,
                transform: phase === "trace" ? "translateY(8px)" : "translateY(0)",
              }}
            >
              Trace
            </span>
          </div>

          {/* X character */}
          <div className="relative overflow-hidden">
            <span
              className="text-4xl font-black tracking-tight inline-block transition-all duration-700"
              style={{
                color: phase === "x" || phase === "done" ? "#1E5185" : "transparent",
                transform: phase === "x" || phase === "done" ? "scale(1) rotate(0deg)" : "scale(0.3) rotate(-180deg)",
                opacity: progress >= 40 ? 1 : 0,
              }}
            >
              X
            </span>
            {/* X glow pulse */}
            {phase === "x" && (
              <span
                className="absolute inset-0 text-4xl font-black text-accent/30 animate-ping inline-block"
                style={{ animationDuration: "1s", animationIterationCount: "1" }}
              >
                X
              </span>
            )}
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-48 h-1 bg-surface-3 rounded-full overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-all duration-100 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Status text */}
        <p className="text-xs text-text-muted transition-all duration-300">
          {progress < 30 && "Authenticating..."}
          {progress >= 30 && progress < 60 && "Loading workspace..."}
          {progress >= 60 && progress < 90 && "Preparing dashboard..."}
          {progress >= 90 && "Ready"}
        </p>
      </div>
    </div>
  );
}
