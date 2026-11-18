import { cn } from "@/lib/utils";
import { ORDER_STATUS_LABELS } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-[1.7rem] font-semibold tracking-tight text-[var(--navy)]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
            {description}
          </p>
        ) : null}
      </div>
      {actions}
    </div>
  );
}

export function Flash({ saved, error }: { saved?: string; error?: string }) {
  if (!saved && !error) return null;
  return (
    <div
      role={error ? "alert" : "status"}
      className={cn(
        "mb-5 rounded-[10px] border px-4 py-3 text-sm",
        error
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-800",
      )}
    >
      {error ?? saved}
    </div>
  );
}

export function Card({
  title,
  children,
  className,
  action,
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "rounded-[12px] border border-[var(--border)] bg-white p-5 shadow-[var(--shadow-soft)]",
        className,
      )}
    >
      {title || action ? (
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          {title ? (
            <h2 className="text-sm font-bold tracking-tight text-[var(--navy)]">
              {title}
            </h2>
          ) : (
            <span />
          )}
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor} className="text-[13px] text-[var(--text-secondary)]">
        {label}
      </Label>
      {children}
      {hint ? <p className="text-xs text-[var(--text-muted)]">{hint}</p> : null}
    </div>
  );
}

export const selectClass =
  "flex h-11 w-full rounded-[8px] border border-[var(--border)] bg-white px-3.5 py-2 text-sm text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/20";

export function Checkbox({
  name,
  label,
  defaultChecked,
  value = "on",
}: {
  name: string;
  label: string;
  defaultChecked?: boolean;
  value?: string;
}) {
  return (
    <label className="flex items-center gap-2.5 text-sm text-[var(--text-primary)]">
      <input
        type="checkbox"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        className="h-4 w-4 rounded border-[var(--border)] accent-[var(--accent)]"
      />
      {label}
    </label>
  );
}

const STATUS_TONE: Record<string, string> = {
  PENDING_PAYMENT: "border-amber-200 bg-amber-50 text-amber-800",
  PAYMENT_VERIFICATION: "border-amber-200 bg-amber-50 text-amber-800",
  AWAITING_VERIFICATION: "border-amber-200 bg-amber-50 text-amber-800",
  PENDING: "border-amber-200 bg-amber-50 text-amber-800",
  PAID: "border-sky-200 bg-sky-50 text-sky-800",
  PROCESSING: "border-sky-200 bg-sky-50 text-sky-800",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  ACTIVE: "border-emerald-200 bg-emerald-50 text-emerald-800",
  PUBLISHED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  FAILED: "border-red-200 bg-red-50 text-red-700",
  CANCELLED: "border-red-200 bg-red-50 text-red-700",
  REFUNDED: "border-violet-200 bg-violet-50 text-violet-800",
  DRAFT: "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]",
  ARCHIVED: "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]",
  INACTIVE: "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]",
};

export function StatusBadge({ status }: { status: string }) {
  const label =
    status === "INACTIVE"
      ? "Inactive"
      : (ORDER_STATUS_LABELS[status] ?? status.replaceAll("_", " "));
  return <Badge className={cn(STATUS_TONE[status])}>{label}</Badge>;
}

export function Table({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[12px] border border-[var(--border)] bg-white shadow-[var(--shadow-soft)]">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">{children}</table>
      </div>
    </div>
  );
}

export const thClass =
  "whitespace-nowrap border-b border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]";
export const tdClass =
  "border-b border-[var(--border)] px-4 py-3.5 align-middle last:border-b-0";
