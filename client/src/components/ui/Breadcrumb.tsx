import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";

interface BreadcrumbItem {
  label: string;
  path?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

export default function Breadcrumb({ items }: BreadcrumbProps) {
  const navigate = useNavigate();

  return (
    <nav className="flex items-center gap-1.5 text-xs text-text-muted mb-4">
      {items.map((item, i) => {
        const isLast = i === items.length - 1;
        return (
          <span key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight size={12} />}
            {isLast || !item.path ? (
              <span className={isLast ? "text-text-primary font-medium" : ""}>{item.label}</span>
            ) : (
              <span
                onClick={() => navigate(item.path!)}
                className="cursor-pointer hover:text-text-secondary transition-colors"
              >
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
