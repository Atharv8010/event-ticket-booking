import { type FormEvent, useEffect, useState } from "react";
import {
  addSeats,
  createEvent,
  deleteEvent,
  getEvents,
  updateEvent,
} from "../api/events";

import type { EventInput } from "../api/events";
import type { Event } from "../types/event";

const CATEGORIES = ["concert", "conference", "sports", "theatre"];

const formatPrice = (value: number) =>
  value.toLocaleString("en-IN", { style: "currency", currency: "INR" });

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

// ISO string -> value for <input type="datetime-local"> (local time)
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

const EMPTY_FORM = {
  eventCode: "",
  name: "",
  venue: "",
  category: "concert",
  dateTime: "",
  ticketPrice: "",
  availableSeats: "",
};
type FormState = typeof EMPTY_FORM;

export default function Admin() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null); // null = adding
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [deletingConfirmId, setDeletingConfirmId] = useState<number | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<number, string>>({});
  const [rowMessage, setRowMessage] = useState<{ id: number; type: "ok" | "error"; text: string } | null>(null);

  async function load() {
    try {
      setEvents(await getEvents());
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Could not load events");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openAdd() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setShowForm(true);
  }

  function openEdit(event: Event) {
    setEditingId(event.id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toLocalInput(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      availableSeats: "", // seats change only through add-seats
    });
    setFormError("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setFormError("");
  }

  const setField = (key: keyof FormState) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    if (!form.dateTime) {
      setFormError("Please choose a date and time");
      return;
    }

    const payload: EventInput = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
    };

    setSaving(true);
    try {
      if (editingId === null) {
        await createEvent({ ...payload, availableSeats: Number(form.availableSeats) });
      } else {
        await updateEvent(editingId, payload);
      }
      closeForm();
      await load(); // the server decides what is upcoming, so reload the list
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save the event");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    setRowMessage(null);
    try {
      await deleteEvent(id);
      setEvents((current) => current.filter((e) => e.id !== id));
      setDeletingConfirmId(null);
    } catch (err) {
      // e.g. 409: the event has bookings
      setRowMessage({
        id,
        type: "error",
        text: err instanceof Error ? err.message : "Could not delete the event",
      });
      setDeletingConfirmId(null);
    }
  }

  async function handleAddSeats(id: number) {
    setRowMessage(null);
    const seats = Number(seatInputs[id]);

    if (!Number.isInteger(seats) || seats < 1) {
      setRowMessage({ id, type: "error", text: "Enter a whole number of 1 or more" });
      return;
    }

    try {
      const updated = await addSeats(id, seats);
      setEvents((current) => current.map((e) => (e.id === id ? updated : e)));
      setSeatInputs((current) => ({ ...current, [id]: "" }));
      setRowMessage({ id, type: "ok", text: `Added ${seats} seats` });
    } catch (err) {
      setRowMessage({
        id,
        type: "error",
        text: err instanceof Error ? err.message : "Could not add seats",
      });
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Manage events</h1>
          <p className="mt-1 text-sm text-slate-500">Add, edit, and delete events, and add seats.</p>
        </div>
        {!showForm && (
          <button onClick={openAdd} className="btn-primary">
            Add event
          </button>
        )}
      </header>

      {showForm && (
        <form onSubmit={handleSubmit} className="card mb-8 space-y-4" noValidate>
          <h2 className="text-lg font-semibold">
            {editingId === null ? "New event" : "Edit event"}
          </h2>

          {formError && (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="eventCode" className="mb-1 block text-sm font-medium text-slate-700">
                Event code
              </label>
              <input id="eventCode" required className="input" value={form.eventCode}
                onChange={(e) => setField("eventCode")(e.target.value)} />
            </div>
            <div>
              <label htmlFor="name" className="mb-1 block text-sm font-medium text-slate-700">
                Name
              </label>
              <input id="name" required className="input" value={form.name}
                onChange={(e) => setField("name")(e.target.value)} />
            </div>
            <div>
              <label htmlFor="venue" className="mb-1 block text-sm font-medium text-slate-700">
                Venue
              </label>
              <input id="venue" required className="input" value={form.venue}
                onChange={(e) => setField("venue")(e.target.value)} />
            </div>
            <div>
              <label htmlFor="category" className="mb-1 block text-sm font-medium text-slate-700">
                Category
              </label>
              <select id="category" className="input capitalize" value={form.category}
                onChange={(e) => setField("category")(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="dateTime" className="mb-1 block text-sm font-medium text-slate-700">
                Date and time
              </label>
              <input id="dateTime" type="datetime-local" required className="input" value={form.dateTime}
                onChange={(e) => setField("dateTime")(e.target.value)} />
            </div>
            <div>
              <label htmlFor="ticketPrice" className="mb-1 block text-sm font-medium text-slate-700">
                Ticket price
              </label>
              <input id="ticketPrice" type="number" min={0} step="0.01" required className="input"
                value={form.ticketPrice} onChange={(e) => setField("ticketPrice")(e.target.value)} />
            </div>
            {editingId === null && (
              <div>
                <label htmlFor="availableSeats" className="mb-1 block text-sm font-medium text-slate-700">
                  Seats
                </label>
                <input id="availableSeats" type="number" min={0} step={1} required className="input"
                  value={form.availableSeats} onChange={(e) => setField("availableSeats")(e.target.value)} />
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Saving..." : editingId === null ? "Create event" : "Save changes"}
            </button>
            <button type="button" onClick={closeForm} className="btn-secondary" disabled={saving}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {pageError && (
        <p role="alert" className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {pageError}
        </p>
      )}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="card h-24 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : events.length === 0 && !pageError ? (
        <div className="py-16 text-center">
          <p className="text-lg font-medium">No upcoming events</p>
          <p className="mt-1 text-sm text-slate-500">Use "Add event" to create one.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {events.map((event) => (
            <li key={event.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold leading-snug">{event.name}</h2>
                    <span className="badge bg-indigo-50 capitalize text-indigo-700">
                      {event.category}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {event.eventCode} · {event.venue} · {formatDate(event.dateTime)}
                  </p>
                  <p className="mt-1 text-sm">
                    <span className="font-medium">{formatPrice(event.ticketPrice)}</span>
                    <span className="text-slate-500"> · {event.availableSeats} seats left</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button onClick={() => openEdit(event)} className="btn-secondary">
                    Edit
                  </button>
                  {deletingConfirmId === event.id ? (
                    <>
                      <button onClick={() => handleDelete(event.id)} className="btn-danger">
                        Yes, delete
                      </button>
                      <button onClick={() => setDeletingConfirmId(null)} className="btn-secondary">
                        Keep
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => {
                        setRowMessage(null);
                        setDeletingConfirmId(event.id);
                      }}
                      className="btn-secondary"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  step={1}
                  placeholder="Seats to add"
                  aria-label={`Seats to add to ${event.name}`}
                  value={seatInputs[event.id] ?? ""}
                  onChange={(e) =>
                    setSeatInputs((current) => ({ ...current, [event.id]: e.target.value }))
                  }
                  className="input w-36"
                />
                <button onClick={() => handleAddSeats(event.id)} className="btn-secondary">
                  Add seats
                </button>
              </div>

              {rowMessage?.id === event.id && (
                <p
                  role={rowMessage.type === "error" ? "alert" : "status"}
                  className={`mt-3 text-sm ${
                    rowMessage.type === "ok" ? "text-green-700" : "text-red-600"
                  }`}
                >
                  {rowMessage.text}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}