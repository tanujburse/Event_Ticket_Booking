import { useState } from "react";
import { Link } from "react-router-dom";
import { eventsApi } from "../api";
import { describeError } from "../api/client";
import { formatDateTime, formatMoney, plural } from "../lib/format";
import Modal from "./Modal.jsx";
import { CheckIcon, MinusIcon, PlusIcon } from "./icons.jsx";

/**
 * Choose a ticket quantity and confirm the booking.
 * `onChanged(updatedEvent?)` lets the parent refresh its seat counts.
 */
export default function BookingModal({ event, onClose, onChanged }) {
  const max = event.seats_available;
  const [qty, setQty] = useState("1");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(null);

  const n = Number(qty);
  const valid = qty !== "" && Number.isInteger(n) && n >= 1 && n <= max;
  const total = valid ? Number(event.ticket_price) * n : 0;

  const step = (delta) => {
    const next = Math.min(max, Math.max(1, (Number.isInteger(n) ? n : 1) + delta));
    setQty(String(next));
  };

  async function confirm(e) {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await eventsApi.book(event.id, n);
      setBooking(result);
      onChanged?.(result.event);
    } catch (err) {
      setError(describeError(err));
      onChanged?.(); // seats may have changed under us; ask the parent to reload
    } finally {
      setBusy(false);
    }
  }

  if (booking) {
    return (
      <Modal title="You're booked" onClose={onClose}>
        <div className="ticket">
          <div className="flex items-start gap-3 p-4">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckIcon />
            </span>
            <div>
              <p className="font-display text-lg font-semibold leading-snug">{booking.event.name}</p>
              <p className="text-sm text-ink-faint">{formatDateTime(booking.event.starts_at)}</p>
            </div>
          </div>
          <div className="ticket-perf" />
          <dl className="grid grid-cols-3 gap-2 p-4 text-sm">
            <div>
              <dt className="text-xs text-ink-faint">Tickets</dt>
              <dd className="font-semibold">{booking.tickets}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-faint">Total paid</dt>
              <dd className="font-semibold">{formatMoney(booking.total_price)}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-faint">Booking</dt>
              <dd className="font-semibold">#{booking.id}</dd>
            </div>
          </dl>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Keep browsing
          </button>
          <Link to="/bookings" className="btn btn-primary" onClick={onClose} data-autofocus>
            View my bookings
          </Link>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <form onSubmit={confirm}>
        <p className="font-display text-lg font-semibold leading-snug">{event.name}</p>
        <p className="text-sm text-ink-faint">
          {event.venue} · {formatDateTime(event.starts_at)}
        </p>

        <div className="mt-6">
          <label htmlFor="ticket-qty" className="label">
            How many tickets?
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="btn btn-ghost h-11 w-11 !p-0"
              onClick={() => step(-1)}
              disabled={n <= 1}
              aria-label="One fewer ticket"
            >
              <MinusIcon />
            </button>
            <input
              id="ticket-qty"
              data-autofocus
              className="field h-11 w-20 text-center text-base font-semibold"
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              step={1}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              aria-invalid={!valid}
              aria-describedby="ticket-hint"
            />
            <button
              type="button"
              className="btn btn-ghost h-11 w-11 !p-0"
              onClick={() => step(1)}
              disabled={n >= max}
              aria-label="One more ticket"
            >
              <PlusIcon />
            </button>
          </div>
          <p id="ticket-hint" className={`mt-2 text-xs ${valid ? "text-ink-faint" : "font-medium text-rose-700"}`}>
            {valid
              ? `${plural(max, "seat")} available`
              : `Enter a whole number from 1 to ${max}.`}
          </p>
        </div>

        <div className="mt-6 flex items-baseline justify-between border-t border-line pt-4">
          <span className="text-sm text-ink-soft">
            {valid ? `${plural(n, "ticket")} × ${formatMoney(event.ticket_price)}` : "Total"}
          </span>
          <span className="font-display text-2xl font-semibold">{formatMoney(total)}</span>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={!valid || busy}>
            {busy ? "Booking…" : `Confirm booking`}
          </button>
        </div>
      </form>
    </Modal>
  );
}
