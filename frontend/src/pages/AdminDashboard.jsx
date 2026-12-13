import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { eventsApi } from "../api";
import { describeError } from "../api/client";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import Modal from "../components/Modal.jsx";
import { PlusIcon } from "../components/icons.jsx";
import { CategoryChip, EmptyState, ErrorPanel, PageHeader, Spinner, StatusChip } from "../components/ui.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { eventState, formatDateTime, formatMoney, plural } from "../lib/format";

function AddSeatsDialog({ event, onClose, onDone }) {
  const [seats, setSeats] = useState("10");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const n = Number(seats);
  const valid = seats !== "" && Number.isInteger(n) && n >= 1;

  async function submit(e) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setError("");
    try {
      onDone(await eventsApi.addSeats(event.id, n), n);
    } catch (err) {
      setError(describeError(err));
      setBusy(false);
    }
  }

  return (
    <Modal title="Add seats" onClose={onClose}>
      <form onSubmit={submit}>
        <p className="text-sm text-ink-soft">
          {event.name} currently has <strong>{plural(event.seats_available, "seat")}</strong> available.
        </p>
        <label className="mt-5 block">
          <span className="label">Seats to add</span>
          <input
            data-autofocus
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            className="field"
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            aria-invalid={!valid}
          />
        </label>
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {error}
          </p>
        )}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={!valid || busy}>
            {busy ? "Adding…" : "Add seats"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminDashboard() {
  const { notify } = useToast();
  const [events, setEvents] = useState(null);
  const [error, setError] = useState("");
  const [showPast, setShowPast] = useState(false);
  const [seatsFor, setSeatsFor] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const load = useCallback(() => {
    setError("");
    return eventsApi
      .list({ include_past: "true" }) // administrators may see events that have started
      .then(setEvents)
      .catch((err) => setError(describeError(err)));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const upcoming = (events || []).filter((e) => eventState(e).key !== "started");
    return {
      upcoming: upcoming.length,
      seats: upcoming.reduce((sum, e) => sum + e.seats_available, 0),
      soldOut: upcoming.filter((e) => e.seats_available <= 0).length,
      past: (events || []).length - upcoming.length,
    };
  }, [events]);

  const rows = (events || []).filter((e) => showPast || eventState(e).key !== "started");

  async function confirmDelete() {
    setBusy(true);
    setDeleteError("");
    try {
      await eventsApi.remove(toDelete.id);
      setEvents((list) => list.filter((e) => e.id !== toDelete.id));
      notify(`Deleted "${toDelete.name}".`);
      setToDelete(null);
    } catch (err) {
      setDeleteError(describeError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Manage events"
        subtitle="Create events, adjust details and top up seats."
        actions={
          <Link to="/admin/events/new" className="btn btn-primary">
            <PlusIcon /> Add event
          </Link>
        }
      />

      {events && (
        <p className="mb-5 text-sm text-ink-soft">
          <strong>{stats.upcoming}</strong> upcoming · <strong>{stats.seats}</strong> seats on sale ·{" "}
          <strong>{stats.soldOut}</strong> sold out · <strong>{stats.past}</strong> past
        </p>
      )}

      {error ? (
        <ErrorPanel message={error} onRetry={load} />
      ) : events === null ? (
        <Spinner label="Loading events…" />
      ) : (
        <>
          <label className="mb-3 inline-flex items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" className="h-4 w-4 rounded border-line" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} />
            Show past events
          </label>

          {rows.length === 0 ? (
            <EmptyState title="No events to show">
              <Link to="/admin/events/new" className="btn btn-primary mt-2">
                Add the first event
              </Link>
            </EmptyState>
          ) : (
            <>
              <div className="grid gap-3 md:hidden">
                {rows.map((e) => {
                  const state = eventState(e);
                  return (
                    <article key={e.id} className="rounded-2xl border border-line bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link to={`/events/${e.id}`} className="font-semibold hover:underline">
                            {e.name}
                          </Link>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <CategoryChip category={e.category} />
                            <span className="text-xs text-ink-faint">{e.code}</span>
                          </div>
                        </div>
                        {state.key === "started" ? (
                          <StatusChip kind="past">Started</StatusChip>
                        ) : state.key === "soldout" ? (
                          <StatusChip kind="soldout">Sold out</StatusChip>
                        ) : null}
                      </div>
                      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-3 text-sm">
                        <div>
                          <dt className="text-xs text-ink-faint">Date</dt>
                          <dd className="mt-1 text-ink-soft">{formatDateTime(e.starts_at)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-ink-faint">Price</dt>
                          <dd className="mt-1">{formatMoney(e.ticket_price)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-ink-faint">Seats</dt>
                          <dd className="mt-1">{e.seats_available}</dd>
                        </div>
                      </dl>
                      <div className="mt-4 grid grid-cols-3 gap-2">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSeatsFor(e)}>
                          Add seats
                        </button>
                        <Link to={`/admin/events/${e.id}/edit`} className="btn btn-ghost btn-sm">
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm text-rose-700"
                          onClick={() => {
                            setDeleteError("");
                            setToDelete(e);
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="hidden overflow-x-auto rounded-2xl border border-line bg-white md:block">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-line bg-paper/60 text-xs text-ink-faint">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Event</th>
                    <th scope="col" className="px-4 py-3 font-medium">Date</th>
                    <th scope="col" className="px-4 py-3 font-medium">Price</th>
                    <th scope="col" className="px-4 py-3 font-medium">Seats</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((e) => {
                    const state = eventState(e);
                    return (
                      <tr key={e.id}>
                        <td className="px-4 py-3">
                          <Link to={`/events/${e.id}`} className="font-semibold hover:underline">
                            {e.name}
                          </Link>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <CategoryChip category={e.category} />
                            <span className="text-xs text-ink-faint">{e.code}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-ink-soft">{formatDateTime(e.starts_at)}</td>
                        <td className="px-4 py-3">{formatMoney(e.ticket_price)}</td>
                        <td className="px-4 py-3">
                          {state.key === "started" ? (
                            <StatusChip kind="past">Started</StatusChip>
                          ) : state.key === "soldout" ? (
                            <StatusChip kind="soldout">Sold out</StatusChip>
                          ) : (
                            e.seats_available
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSeatsFor(e)}>
                              Add seats
                            </button>
                            <Link to={`/admin/events/${e.id}/edit`} className="btn btn-ghost btn-sm">
                              Edit
                            </Link>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm text-rose-700"
                              onClick={() => {
                                setDeleteError("");
                                setToDelete(e);
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </>
          )}
        </>
      )}

      {seatsFor && (
        <AddSeatsDialog
          event={seatsFor}
          onClose={() => setSeatsFor(null)}
          onDone={(updated, added) => {
            setEvents((list) => list.map((e) => (e.id === updated.id ? updated : e)));
            notify(`Added ${plural(added, "seat")} to "${updated.name}".`);
            setSeatsFor(null);
          }}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete this event?"
          message={`"${toDelete.name}" will be removed permanently, along with any bookings made for it. This can't be undone.`}
          confirmLabel="Delete event"
          cancelLabel="Keep event"
          danger
          busy={busy}
          error={deleteError}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
