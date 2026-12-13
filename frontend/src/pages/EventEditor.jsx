import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { eventsApi } from "../api";
import { ApiError, describeError } from "../api/client";
import EventForm from "../components/EventForm.jsx";
import { ArrowLeftIcon } from "../components/icons.jsx";
import { ErrorPanel, PageHeader, Spinner } from "../components/ui.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { toLocalInput } from "../lib/format";

/** Add Event (/admin/events/new) and Edit Event (/admin/events/:id/edit). */
export default function EventEditor() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { notify } = useToast();
  const [initial, setInitial] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    if (!editing) {
      // Sensible defaults: tomorrow at 19:00 local time.
      const start = new Date();
      start.setDate(start.getDate() + 1);
      start.setHours(19, 0, 0, 0);
      setInitial({
        code: "",
        name: "",
        venue: "",
        category: "concert",
        description: "",
        starts_at: toLocalInput(start.toISOString()),
        ticket_price: "",
        seats_available: "100",
      });
      return;
    }
    setInitial(null);
    eventsApi
      .get(id)
      .then((e) =>
        setInitial({
          code: e.code,
          name: e.name,
          venue: e.venue,
          category: e.category,
          description: e.description || "",
          starts_at: toLocalInput(e.starts_at),
          ticket_price: e.ticket_price,
          seats_available: String(e.seats_available),
        })
      )
      .catch((err) =>
        setError(err instanceof ApiError && err.status === 404 ? "That event no longer exists." : describeError(err))
      );
  }, [id, editing]);

  async function save(payload) {
    const saved = editing ? await eventsApi.update(id, payload) : await eventsApi.create(payload);
    notify(editing ? `Saved changes to "${saved.name}".` : `Created "${saved.name}".`);
    navigate("/admin");
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/admin" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-ink-soft hover:text-ink">
        <ArrowLeftIcon /> Manage events
      </Link>
      <PageHeader title={editing ? "Edit event" : "Add event"} />
      {error ? (
        <ErrorPanel message={error} />
      ) : !initial ? (
        <Spinner label="Loading event…" />
      ) : (
        <EventForm
          initial={initial}
          submitLabel={editing ? "Save changes" : "Create event"}
          onSubmit={save}
          onCancel={() => navigate("/admin")}
        />
      )}
    </div>
  );
}
