import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { bookingsApi } from "../api";
import { describeError } from "../api/client";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { CategoryChip, EmptyState, ErrorPanel, PageHeader, Spinner, StatusChip } from "../components/ui.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { categoryMeta } from "../lib/categories";
import { formatDateTime, formatMoney, plural } from "../lib/format";

const TABS = [
  { value: "all", label: "All" },
  { value: "confirmed", label: "Confirmed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function MyBookings() {
  const { notify } = useToast();
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");
  const [toCancel, setToCancel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const load = useCallback(() => {
    setError("");
    return bookingsApi
      .mine()
      .then(setBookings)
      .catch((err) => setError(describeError(err)));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function confirmCancel() {
    setBusy(true);
    setCancelError("");
    try {
      const updated = await bookingsApi.cancel(toCancel.id);
      setBookings((list) => list.map((b) => (b.id === updated.id ? updated : b)));
      notify(`Booking #${updated.id} cancelled. ${plural(updated.tickets, "seat")} returned.`);
      setToCancel(null);
    } catch (err) {
      setCancelError(describeError(err));
      load(); // the booking's state may have changed (e.g. the event started)
    } finally {
      setBusy(false);
    }
  }

  const visible = bookings?.filter((b) => tab === "all" || b.status === tab) ?? [];

  return (
    <>
      <PageHeader title="My bookings" subtitle="Your tickets, past and present." />

      <div role="group" aria-label="Filter bookings by status" className="mb-6 inline-flex rounded-xl border border-line bg-white p-1">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            aria-pressed={tab === t.value}
            onClick={() => setTab(t.value)}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
              tab === t.value ? "bg-ink text-white" : "text-ink-soft hover:bg-paper"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error ? (
        <ErrorPanel message={error} onRetry={load} />
      ) : bookings === null ? (
        <Spinner label="Loading your bookings…" />
      ) : visible.length === 0 ? (
        <EmptyState title={tab === "all" ? "No bookings yet" : `No ${tab} bookings`}>
          {tab === "all" ? (
            <>
              When you book tickets they show up here.
              <div className="mt-4">
                <Link to="/" className="btn btn-primary">
                  Browse events
                </Link>
              </div>
            </>
          ) : (
            "Nothing here right now."
          )}
        </EmptyState>
      ) : (
        <ul className="grid gap-5 lg:grid-cols-2">
          {visible.map((b) => {
            const cancelled = b.status === "cancelled";
            const started = b.event.has_started;
            return (
              <li key={b.id} className={`ticket ${cancelled ? "opacity-80" : ""}`}>
                <div className={`h-1.5 ${cancelled ? "bg-line" : categoryMeta(b.event.category).bar}`} aria-hidden="true" />
                <div className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusChip kind={b.status}>{cancelled ? "Cancelled" : "Confirmed"}</StatusChip>
                    <CategoryChip category={b.event.category} />
                    <span className="ml-auto text-xs text-ink-faint">Booking #{b.id}</span>
                  </div>
                  <h3 className={`mt-3 text-xl font-semibold leading-snug ${cancelled ? "line-through decoration-ink-faint/50" : ""}`}>
                    <Link to={`/events/${b.event.id}`} className="hover:underline">
                      {b.event.name}
                    </Link>
                  </h3>
                  <p className="mt-1 text-sm text-ink-soft">
                    {b.event.venue} · {formatDateTime(b.event.starts_at)}
                  </p>
                </div>
                <div className="ticket-perf" />
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div className="text-sm">
                    <p className="font-semibold">
                      {plural(b.tickets, "ticket")} · {formatMoney(b.total_price)}
                    </p>
                    <p className="text-xs text-ink-faint">
                      {cancelled && b.cancelled_at
                        ? `Cancelled ${formatDateTime(b.cancelled_at)}`
                        : `Booked ${formatDateTime(b.booked_at)}`}
                    </p>
                  </div>
                  {b.can_cancel ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setCancelError("");
                        setToCancel(b);
                      }}
                    >
                      Cancel booking
                    </button>
                  ) : (
                    !cancelled &&
                    started && <span className="text-xs text-ink-faint">Event started · can't be cancelled</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {toCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`${plural(toCancel.tickets, "ticket")} for ${toCancel.event.name} (${formatMoney(
            toCancel.total_price
          )}) will be cancelled and the seats released. This can't be undone.`}
          confirmLabel="Cancel booking"
          cancelLabel="Keep booking"
          danger
          busy={busy}
          error={cancelError}
          onConfirm={confirmCancel}
          onCancel={() => setToCancel(null)}
        />
      )}
    </>
  );
}
