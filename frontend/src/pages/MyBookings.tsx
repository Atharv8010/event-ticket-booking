import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cancelBooking, getMyBookings } from "../api/bookings";
import type { Booking } from "../types/booking";

const formatPrice = (value: number) =>
  value.toLocaleString("en-IN", { style: "currency", currency: "INR" }); // same currency as Events

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export default function MyBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Which booking is waiting for "are you sure?", which is being cancelled
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [cancelError, setCancelError] = useState<{ id: number; text: string } | null>(null);

  useEffect(() => {
    let ignore = false;

    getMyBookings()
      .then((data) => {
        if (!ignore) setBookings(data);
      })
      .catch((err) => {
        if (!ignore) setError(err instanceof Error ? err.message : "Could not load bookings");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  async function handleCancel(id: number) {
    setCancellingId(id);
    setCancelError(null);
    try {
      await cancelBooking(id);
      // Update this one booking locally, no reload needed
      setBookings((current) =>
        current.map((b) => (b.id === id ? { ...b, status: "CANCELLED" } : b))
      );
      setConfirmingId(null);
    } catch (err) {
      setCancelError({
        id,
        text: err instanceof Error ? err.message : "Could not cancel the booking",
      });
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">My bookings</h1>
        <p className="mt-1 text-sm text-slate-500">Your tickets, newest first.</p>
      </header>

      {error && (
        <p role="alert" className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="card animate-pulse space-y-3">
              <div className="h-5 w-1/2 rounded bg-slate-200" />
              <div className="h-4 w-1/3 rounded bg-slate-200" />
              <div className="h-4 w-2/3 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      ) : bookings.length === 0 && !error ? (
        <div className="py-16 text-center">
          <p className="text-lg font-medium">No bookings yet</p>
          <p className="mt-1 text-sm text-slate-500">
            <Link to="/" className="font-medium text-indigo-600 hover:text-indigo-700">
              Browse events
            </Link>{" "}
            and book your first tickets.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {bookings.map((booking) => {
            const confirmed = booking.status === "CONFIRMED";
            const started = booking.event
              ? new Date(booking.event.dateTime) <= new Date()
              : false;
            // Same rule as the backend: confirmed, and the event hasn't started
            const canCancel = confirmed && !started;

            return (
              <li key={booking.id} className="card">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold leading-snug">
                      {booking.event?.name ?? `Event #${booking.eventId}`}
                    </h2>
                    {booking.event && (
                      <>
                        <p className="mt-1 text-sm text-slate-500">{booking.event.venue}</p>
                        <p className="text-sm text-slate-500">
                          {formatDate(booking.event.dateTime)}
                        </p>
                      </>
                    )}
                  </div>
                  <span
                    className={`badge ${
                      confirmed ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {confirmed ? "Confirmed" : "Cancelled"}
                  </span>
                </div>

                <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
                  <div>
                    <dt className="text-slate-400">Tickets</dt>
                    <dd className="font-medium">{booking.tickets}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Total</dt>
                    <dd className="font-medium">{formatPrice(booking.totalPrice)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Booked on</dt>
                    <dd className="font-medium">{formatDate(booking.bookedAt)}</dd>
                  </div>
                </dl>

                {canCancel && (
                  <div className="mt-4 flex items-center gap-2">
                    {confirmingId === booking.id ? (
                      <>
                        <button
                          onClick={() => handleCancel(booking.id)}
                          disabled={cancellingId === booking.id}
                          className="btn-danger"
                        >
                          {cancellingId === booking.id ? "Cancelling..." : "Yes, cancel"}
                        </button>
                        <button
                          onClick={() => setConfirmingId(null)}
                          disabled={cancellingId === booking.id}
                          className="btn-secondary"
                        >
                          Keep booking
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => {
                          setCancelError(null);
                          setConfirmingId(booking.id);
                        }}
                        className="btn-secondary"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                )}

                {cancelError?.id === booking.id && (
                  <p role="alert" className="mt-3 text-sm text-red-600">
                    {cancelError.text}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}