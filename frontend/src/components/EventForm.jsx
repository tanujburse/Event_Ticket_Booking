import { useState } from "react";
import { describeError, fieldErrors } from "../api/client";
import { CATEGORIES } from "../lib/categories";
import { fromLocalInput } from "../lib/format";
import { Field } from "./ui.jsx";

/**
 * Shared create/edit form for administrators.
 * `initial` uses form-friendly values; `onSubmit(payload)` must return a promise
 * and may throw an ApiError, whose field errors are shown beside the inputs.
 */
export default function EventForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));
  const invalid = (key) => (errors[key] ? true : undefined);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError("");
    try {
      await onSubmit({
        code: values.code.trim(),
        name: values.name.trim(),
        venue: values.venue.trim(),
        category: values.category,
        description: values.description.trim(),
        starts_at: fromLocalInput(values.starts_at),
        ticket_price: values.ticket_price,
        seats_available: Number(values.seats_available),
      });
    } catch (err) {
      const fields = fieldErrors(err);
      setErrors(fields);
      setFormError(Object.keys(fields).length ? "Please fix the highlighted fields." : describeError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-6" noValidate={false}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Event code" error={errors.code} hint="Unique, e.g. MUS-001. Letters, numbers, - and _.">
          <input className="field" required maxLength={30} value={values.code} onChange={set("code")} aria-invalid={invalid("code")} />
        </Field>
        <Field label="Category" error={errors.category}>
          <select className="field" required value={values.category} onChange={set("category")} aria-invalid={invalid("category")}>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Event name" error={errors.name}>
        <input className="field" required maxLength={200} value={values.name} onChange={set("name")} aria-invalid={invalid("name")} />
      </Field>

      <Field label="Venue" error={errors.venue}>
        <input className="field" required maxLength={200} value={values.venue} onChange={set("venue")} aria-invalid={invalid("venue")} />
      </Field>

      <Field label="Description" error={errors.description} hint="Optional. Shown on the event page.">
        <textarea className="field min-h-[96px]" value={values.description} onChange={set("description")} aria-invalid={invalid("description")} />
      </Field>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Date and time" error={errors.starts_at}>
          <input type="datetime-local" className="field" required value={values.starts_at} onChange={set("starts_at")} aria-invalid={invalid("starts_at")} />
        </Field>
        <Field label="Ticket price" error={errors.ticket_price}>
          <input type="number" min="0" step="0.01" inputMode="decimal" className="field" required value={values.ticket_price} onChange={set("ticket_price")} aria-invalid={invalid("ticket_price")} />
        </Field>
        <Field label="Seats available" error={errors.seats_available}>
          <input type="number" min="0" step="1" inputMode="numeric" className="field" required value={values.seats_available} onChange={set("seats_available")} aria-invalid={invalid("seats_available")} />
        </Field>
      </div>

      {formError && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {formError}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
