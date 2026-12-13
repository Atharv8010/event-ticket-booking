import { memo, useCallback, useEffect, useState } from "react";
import { getEvents, searchEvents } from "../api/events";
import { bookTickets } from "../api/bookings";
import type { Event } from "../types/event";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const CATEGORIES = ["concert", "conference", "sports", "theatre"];

const formatPrice = (value: number) =>
  value.toLocaleString("en-IN", { style: "currency", currency: "INR" }); // change currency if needed

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

const EMPTY_FILTERS = {
  name: "",
  category: "",
  minPrice: "",
  maxPrice: "",
  startDate: "",
  endDate: "",
};
type Filters = typeof EMPTY_FILTERS;

// Turns the filter form into the query the backend expects (empty ones are left out)
function toQuery(filters: Filters): Record<string, string> {
  const query: Record<string, string> = {};
  if (filters.name.trim()) query.name = filters.name.trim();
  if (filters.category) query.category = filters.category;
  if (filters.minPrice) query.minPrice = filters.minPrice;
  if (filters.maxPrice) query.maxPrice = filters.maxPrice;
  if (filters.startDate) {
    query.startDate = new Date(`${filters.startDate}T00:00:00`).toISOString();
  }
  if (filters.endDate) {
    query.endDate = new Date(`${filters.endDate}T23:59:59`).toISOString();
  }
  return query;
}

interface EventCardProps {
  event: Event;
  onBooked: (eventId: number, ticketsBooked: number) => void;
}

const EventCard = memo(function EventCard({ event, onBooked }: EventCardProps) {
  const [tickets, setTickets] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const soldOut = event.availableSeats === 0;
  const started = new Date(event.dateTime) <= new Date();
  const disabled = soldOut || started || busy;

  async function handleBook() {
    setBusy(true);
    setMessage(null);
    try {
      await bookTickets(event.id, tickets);
      onBooked(event.id, tickets);
      setTickets(1);
      setMessage({ type: "ok", text: "Booked! See it in My Bookings." });
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Booking failed",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="card flex flex-col">
      <div className="mb-3 flex items-center justify-between">
        <span className="badge bg-indigo-50 capitalize text-indigo-700">{event.category}</span>
        <span className="text-xs text-slate-400">{event.eventCode}</span>
      </div>

      <h3 className="text-lg font-semibold leading-snug">{event.name}</h3>
      <p className="mt-1 text-sm text-slate-500">{event.venue}</p>
      <p className="text-sm text-slate-500">{formatDate(event.dateTime)}</p>

      <div className="mt-4 flex items-end justify-between">
        <p className="text-xl font-semibold">{formatPrice(event.ticketPrice)}</p>
        <p
          className={`text-sm ${
            soldOut ? "font-medium text-red-600" : "text-slate-500"
          }`}
        >
          {soldOut ? "Sold out" : `${event.availableSeats} seats left`}
        </p>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <input
          type="number"
          min={1}
          max={Math.max(event.availableSeats, 1)}
          value={tickets}
          disabled={disabled}
          aria-label={`Number of tickets for ${event.name}`}
          onChange={(e) => {
            const value = Math.floor(Number(e.target.value));
            setTickets(Math.min(Math.max(value || 1, 1), Math.max(event.availableSeats, 1)));
          }}
          className="input w-20"
        />
        <button onClick={handleBook} disabled={disabled} className="btn-primary flex-1">
          {started ? "Started" : soldOut ? "Sold out" : busy ? "Booking..." : "Book"}
        </button>
      </div>

      {message && (
        <p
          role={message.type === "error" ? "alert" : "status"}
          className={`mt-3 text-sm ${
            message.type === "ok" ? "text-green-700" : "text-red-600"
          }`}
        >
          {message.text}
        </p>
      )}
    </article>
  );
});

function SkeletonCard() {
  return (
    <div className="card animate-pulse space-y-3">
      <div className="h-5 w-20 rounded-full bg-slate-200" />
      <div className="h-5 w-3/4 rounded bg-slate-200" />
      <div className="h-4 w-1/2 rounded bg-slate-200" />
      <div className="h-4 w-2/3 rounded bg-slate-200" />
      <div className="h-9 w-full rounded-lg bg-slate-200" />
    </div>
  );
}

export default function Events() {
    
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [showMore, setShowMore] = useState(false);
  

  // Loads events whenever the filters change, waiting 300 ms after the last keystroke
  useEffect(() => {
    let ignore = false; // drops the result if a newer request started

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const query = toQuery(filters);
        const data =
          Object.keys(query).length === 0 ? await getEvents() : await searchEvents(query);
        if (!ignore) setEvents(data);
      } catch (err) {
        if (!ignore) setError(err instanceof Error ? err.message : "Could not load events");
      } finally {
        if (!ignore) setLoading(false);
      }
    }, 300);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [filters]);

  // After a booking, lower the seat count locally (no need to reload the list)
  const handleBooked = useCallback((eventId: number, ticketsBooked: number) => {
    setEvents((current) =>
      current.map((e) =>
        e.id === eventId ? { ...e, availableSeats: e.availableSeats - ticketsBooked } : e
      )
    );
  }, []);

  const setFilter = (key: keyof Filters) => (value: string) =>
    setFilters((current) => ({ ...current, [key]: value }));

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Upcoming events</h1>
        <p className="mt-1 text-sm text-slate-500">Find something to go to and book your seats.</p>
      </header>

      <section aria-label="Search and filters" className="card mb-8 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="search"
            placeholder="Search by name..."
            aria-label="Search by name"
            value={filters.name}
            onChange={(e) => setFilter("name")(e.target.value)}
            className="input"
          />
          <select
            aria-label="Category"
            value={filters.category}
            onChange={(e) => setFilter("category")(e.target.value)}
            className="input sm:w-48"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c} className="capitalize">
                {c}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            className="btn-secondary"
            aria-expanded={showMore}
          >
            {showMore ? "Fewer filters" : "More filters"}
          </button>
        </div>

        {showMore && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="number"
              min={0}
              placeholder="Min price"
              aria-label="Minimum price"
              value={filters.minPrice}
              onChange={(e) => setFilter("minPrice")(e.target.value)}
              className="input"
            />
            <input
              type="number"
              min={0}
              placeholder="Max price"
              aria-label="Maximum price"
              value={filters.maxPrice}
              onChange={(e) => setFilter("maxPrice")(e.target.value)}
              className="input"
            />
            <input
              type="date"
              aria-label="From date"
              value={filters.startDate}
              onChange={(e) => setFilter("startDate")(e.target.value)}
              className="input"
            />
            <input
              type="date"
              aria-label="To date"
              value={filters.endDate}
              onChange={(e) => setFilter("endDate")(e.target.value)}
              className="input"
            />
          </div>
        )}

        {hasFilters && (
          <button
            type="button"
            onClick={() => setFilters(EMPTY_FILTERS)}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Clear all filters
          </button>
        )}
      </section>

      {error && (
        <p role="alert" className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : events.length === 0 && !error ? (
        <div className="py-16 text-center">
          <p className="text-lg font-medium">No events found</p>
          <p className="mt-1 text-sm text-slate-500">
            {hasFilters ? "Try changing or clearing your filters." : "Check back soon."}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBooked={handleBooked} />
          ))}
        </div>
      )}
    </div>
  );
}