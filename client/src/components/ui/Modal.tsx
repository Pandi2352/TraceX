import { useEffect, useRef } from "react";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: "default" | "wide" | "full";
}

const sizeClass = {
  default: "w-full max-w-lg",
  wide: "w-full max-w-4xl",
  full: "w-full max-w-[90vw]",
};

export default function Modal({ open, onClose, title, children, size = "default" }: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const startedOnOverlay = useRef(false);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={overlayRef}
      onPointerDown={(e) => {
        startedOnOverlay.current = e.target === overlayRef.current;
      }}
      onPointerUp={(e) => {
        if (startedOnOverlay.current && e.target === overlayRef.current) {
          onClose();
        }
        startedOnOverlay.current = false;
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30"
    >
      <div
        className={`${sizeClass[size]} rounded-md bg-white border border-border max-h-[90vh] flex flex-col`}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border shrink-0">
          <h2 className="text-sm font-semibold text-text-primary">{title}</h2>
          <button
            onClick={onClose}
            className="flex items-center justify-center w-7 h-7 cursor-pointer text-text-muted hover:text-text-primary transition-colors duration-150"
          >
            <X size={16} />
          </button>
        </div>
        <div className="px-5 py-4 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}
