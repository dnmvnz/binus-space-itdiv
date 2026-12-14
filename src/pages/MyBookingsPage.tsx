import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { CalendarX2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Booking } from '../types';
import {
  formatDisplayDate,
  formatShortDate,
  isBookingPast,
  isBookingUpcoming,
} from '../utils/dateTime';

type TabType = 'upcoming' | 'past';

export function MyBookingsPage() {
  const { bookings, rooms, cancelBooking, addToast } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabType>('upcoming');
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);

  const roomMap = useMemo(() => {
    const map = new Map<number, string>();
    rooms.forEach((r) => map.set(r.id, r.name));
    return map;
  }, [rooms]);

  const upcomingBookings = useMemo(() => {
    return bookings
      .filter(isBookingUpcoming)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.start.localeCompare(b.start);
      });
  }, [bookings]);

  const pastBookings = useMemo(() => {
    return bookings
      .filter(isBookingPast)
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.start.localeCompare(a.start);
      });
  }, [bookings]);

  const displayedBookings =
    activeTab === 'upcoming' ? upcomingBookings : pastBookings;

  const handleConfirmCancel = () => {
    if (!bookingToCancel) return;
    const roomName =
      roomMap.get(bookingToCancel.roomId) ?? `Room ${bookingToCancel.roomId}`;
    cancelBooking(bookingToCancel.id);
    addToast(
      'info',
      `Booking cancelled for ${roomName} (${formatShortDate(bookingToCancel.date)}, ${bookingToCancel.start}–${bookingToCancel.end})`
    );
    setBookingToCancel(null);
  };

  return (
    <div className="page-container">
      <h1 className="page-title">My Bookings</h1>

      <div className="tabs-bar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'upcoming'}
          className={`tab-btn ${activeTab === 'upcoming' ? 'active' : ''}`}
          onClick={() => setActiveTab('upcoming')}
        >
          Upcoming ({upcomingBookings.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'past'}
          className={`tab-btn ${activeTab === 'past' ? 'active' : ''}`}
          onClick={() => setActiveTab('past')}
        >
          Past ({pastBookings.length})
        </button>
      </div>

      {displayedBookings.length === 0 ? (
        <div className="empty-state">
          <CalendarX2 size={36} className="empty-icon" />
          <p className="empty-title">
            {activeTab === 'upcoming'
              ? 'No upcoming bookings.'
              : 'No past bookings.'}
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/rooms')}
          >
            Browse rooms
          </button>
        </div>
      ) : (
        <div className="bookings-list">
          {displayedBookings.map((b) => {
            const roomName = roomMap.get(b.roomId) ?? `Room ${b.roomId}`;
            return (
              <div key={b.id} className="booking-row">
                <div className="booking-date">{formatShortDate(b.date)}</div>
                <div className="booking-time">
                  {b.start}–{b.end}
                </div>
                <div className="booking-main">
                  <Link to={`/rooms/${b.roomId}`} className="booking-room-link">
                    {roomName}
                  </Link>
                  <span className="booking-dot">·</span>
                  <span className="booking-purpose">{b.purpose}</span>
                </div>
                <div className="booking-attendees">
                  {b.attendees} {b.attendees === 1 ? 'person' : 'people'}
                </div>
                <div className="booking-actions">
                  {activeTab === 'upcoming' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setBookingToCancel(b)}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {bookingToCancel && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBookingToCancel(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-modal-title"
        >
          <div className="modal-card modal-card-sm">
            <h2 id="cancel-modal-title" className="modal-title">
              Cancel this booking?
            </h2>
            <div className="cancel-summary">
              <p className="cancel-summary-room">
                {roomMap.get(bookingToCancel.roomId) ??
                  `Room ${bookingToCancel.roomId}`}{' '}
                · {formatDisplayDate(bookingToCancel.date)} ·{' '}
                {bookingToCancel.start}–{bookingToCancel.end}
              </p>
              <p className="muted-text">
                {bookingToCancel.purpose} · {bookingToCancel.attendees}{' '}
                {bookingToCancel.attendees === 1 ? 'person' : 'people'}
              </p>
            </div>
            <p className="muted-text">This can&apos;t be undone.</p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setBookingToCancel(null)}
              >
                Keep booking
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirmCancel}
              >
                Cancel booking
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
