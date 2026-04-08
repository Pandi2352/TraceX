import Modal from "./Modal";
import { AlertTriangle } from "lucide-react";

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  note?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  variant?: "danger" | "warning" | "default";
}

const variantStyles = {
  danger: { btn: "bg-error hover:bg-error/90 text-white", icon: "text-error", noteBg: "bg-error/5 border-error/20" },
  warning: { btn: "bg-warning hover:bg-warning/90 text-white", icon: "text-warning", noteBg: "bg-warning/5 border-warning/20" },
  default: { btn: "bg-accent hover:bg-accent-hover text-white", icon: "text-accent", noteBg: "bg-surface-1 border-border" },
};

export default function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  message,
  note,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  loading = false,
  variant = "default",
}: ConfirmModalProps) {
  const styles = variantStyles[variant];

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 ${variant === "danger" ? "bg-error/10" : variant === "warning" ? "bg-warning/10" : "bg-accent/10"}`}>
            <AlertTriangle size={18} className={styles.icon} />
          </div>
          <p className="text-sm text-text-secondary leading-relaxed pt-1">{message}</p>
        </div>

        {note && (
          <div className={`rounded-md border px-4 py-3 ${styles.noteBg}`}>
            <p className="text-xs text-text-secondary">{note}</p>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-3 py-1.5 rounded-md cursor-pointer text-sm text-text-secondary border border-border hover:bg-surface-3/60 transition-colors duration-150"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-3 py-1.5 rounded-md cursor-pointer text-sm font-medium transition-colors duration-150 disabled:opacity-50 ${styles.btn}`}
          >
            {loading ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
