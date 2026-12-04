import { Link } from "@tanstack/react-router";
import { ChevronRight, Home } from "lucide-react";

export type BreadcrumbItem = {
  label: string;
  to?: string;
};

export function SeoBreadcrumbs({
  items,
  className = "",
}: {
  items: BreadcrumbItem[];
  className?: string;
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={`mb-5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground ${className}`}
    >
      <Link
        to="/"
        className="inline-flex items-center gap-1 font-medium transition hover:text-primary"
      >
        <Home className="h-3.5 w-3.5" /> Trang chủ
      </Link>
      {items.map((item, idx) => (
        <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
          <ChevronRight className="h-3.5 w-3.5 opacity-50" />
          {item.to ? (
            <a href={item.to} className="font-medium transition hover:text-primary">
              {item.label}
            </a>
          ) : (
            <span className="max-w-60 truncate font-semibold text-foreground sm:max-w-96">
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
