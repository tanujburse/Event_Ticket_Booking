import { CATEGORIES } from "../lib/categories";
import { SearchIcon } from "./icons.jsx";

export const EMPTY_FILTERS = { q: "", category: "", dateFrom: "", dateTo: "", minPrice: "", maxPrice: "" };

export const hasActiveFilters = (f) => Object.values(f).some((v) => String(v).trim() !== "");

/** Convert UI filter state into API query params (dates become local-day ISO bounds). */
export function filtersToParams(f) {
  const params = {};
  if (f.q.trim()) params.q = f.q.trim();
  if (f.category) params.category = f.category;
  if (f.dateFrom) params.date_from = new Date(`${f.dateFrom}T00:00:00`).toISOString();
  if (f.dateTo) params.date_to = new Date(`${f.dateTo}T23:59:59.999`).toISOString();
  if (f.minPrice !== "") params.min_price = f.minPrice;
  if (f.maxPrice !== "") params.max_price = f.maxPrice;
  return params;
}

export default function EventFilters({ filters, onChange }) {
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value });

  return (
    <section aria-label="Search and filter events" className="mb-6 space-y-4 rounded-2xl border border-line bg-white p-4">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
        <input
          type="search"
          className="field pl-9"
          placeholder="Search by event name or venue"
          aria-label="Search by event name or venue"
          value={filters.q}
          onChange={set("q")}
        />
      </div>

      <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
        {[{ value: "", label: "All" }, ...CATEGORIES].map((c) => {
          const active = filters.category === c.value;
          return (
            <button
              key={c.value || "all"}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ ...filters, category: c.value })}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                active ? "bg-ink text-white" : "border border-line bg-white text-ink-soft hover:bg-paper"
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <label className="block">
          <span className="label">From date</span>
          <input type="date" className="field" value={filters.dateFrom} onChange={set("dateFrom")} />
        </label>
        <label className="block">
          <span className="label">To date</span>
          <input type="date" className="field" value={filters.dateTo} min={filters.dateFrom || undefined} onChange={set("dateTo")} />
        </label>
        <label className="block">
          <span className="label">Min price</span>
          <input type="number" min="0" step="1" inputMode="decimal" className="field" placeholder="0" value={filters.minPrice} onChange={set("minPrice")} />
        </label>
        <label className="block">
          <span className="label">Max price</span>
          <input type="number" min="0" step="1" inputMode="decimal" className="field" placeholder="Any" value={filters.maxPrice} onChange={set("maxPrice")} />
        </label>
        <div className="col-span-2 flex items-end lg:col-span-1">
          <button
            type="button"
            className="btn btn-ghost w-full"
            onClick={() => onChange(EMPTY_FILTERS)}
            disabled={!hasActiveFilters(filters)}
          >
            Clear filters
          </button>
        </div>
      </div>
    </section>
  );
}
