import { categoryMeta } from "../lib/categories";

export function CategoryChip({ category }) {
  const meta = categoryMeta(category);
  return <span className={`chip ${meta.chip}`}>{meta.label}</span>;
}

const STATUS_STYLES = {
  confirmed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  cancelled: "bg-rose-50 text-rose-800 ring-rose-200",
  past: "bg-paper text-ink-faint ring-line",
  soldout: "bg-amber-50 text-amber-900 ring-amber-200",
};

export function StatusChip({ kind, children }) {
  return <span className={`chip ${STATUS_STYLES[kind] || STATUS_STYLES.past}`}>{children}</span>;
}

export function Spinner({ label = "Loading…" }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-ink-faint" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-ink" aria-hidden="true" />
      {label}
    </div>
  );
}

export function ErrorPanel({ message, onRetry }) {
  return (
    <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
      <p className="text-sm font-medium text-rose-900">{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-ghost mt-4" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white/60 px-6 py-14 text-center">
      <h3 className="text-lg font-semibold">{title}</h3>
      <div className="mx-auto mt-2 max-w-sm text-sm text-ink-faint">{children}</div>
    </div>
  );
}

/** Label + control + inline error. The control is nested so the label is implicit. */
export function Field({ label, error, hint, children }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-ink-faint">{hint}</span>}
      {error && (
        <span role="alert" className="mt-1 block text-xs font-medium text-rose-700">
          {error}
        </span>
      )}
    </label>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-xl text-ink-faint">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
