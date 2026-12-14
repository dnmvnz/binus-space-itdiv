import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import type { Booking, Room } from '../types';
import { useApp } from '../context/AppContext';
import {
  formatShortDate,
  generateTimeOptions,
  getMaxDateString,
  getTodayString,
  minutesToTime,
  timeToMinutes,
} from '../utils/dateTime';
import {
  hasValidationErrors,
  validateBooking,
} from '../utils/bookingValidation';

interface BookingModalProps {
  room: Room;
  initialDate: string;
  initialStart?: string;
  editingBooking?: Booking | null;
  onClose: () => void;
}

export function BookingModal({
  room,
  initialDate,
  initialStart = '',
  editingBooking = null,
  onClose,
}: BookingModalProps) {
  const { rooms, schedules, bookings, addBooking, updateBookingTime, addToast } = useApp();

  const today = getTodayString();
  const maxDate = getMaxDateString();

  const [date, setDate] = useState(editingBooking ? editingBooking.date : initialDate);
  const [start, setStart] = useState(() => {
    if (editingBooking) return editingBooking.start;
    return initialStart;
  });
  const [end, setEnd] = useState(() => {
    if (editingBooking) return editingBooking.end;
    if (initialStart) {
      const nextMin = Math.min(
        timeToMinutes(initialStart) + 60,
        timeToMinutes(room.closeTime)
      );
      return minutesToTime(nextMin);
    }
    return '';
  });
  const [attendees, setAttendees] = useState<string>(
    editingBooking ? String(editingBooking.attendees) : '2'
  );
  const [purpose, setPurpose] = useState<string>(
    editingBooking ? editingBooking.purpose : ''
  );

  const [touched, setTouched] = useState<{
    date: boolean;
    time: boolean;
    attendees: boolean;
    purpose: boolean;
  }>({
    date: false,
    time: false,
    attendees: false,
    purpose: false,
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const timeOptions = useMemo(
    () => generateTimeOptions(room.openTime, room.closeTime),
    [room.openTime, room.closeTime]
  );

  const errors = useMemo(
    () =>
      validateBooking({
        room,
        allRooms: rooms,
        schedules,
        bookings,
        date,
        start,
        end,
        attendees,
        purpose,
        excludeBookingId: editingBooking?.id,
      }),
    [room, rooms, schedules, bookings, date, start, end, attendees, purpose, editingBooking]
  );

  const isInvalid = hasValidationErrors(errors);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched({ date: true, time: true, attendees: true, purpose: true });
    if (isInvalid) return;

    if (editingBooking) {
      updateBookingTime(editingBooking.id, start, end);
      addToast(
        'success',
        `Booking moved to ${formatShortDate(date)}, ${start}–${end}`
      );
    } else {
      addBooking({
        roomId: room.id,
        date,
        start,
        end,
        attendees: Number(attendees),
        purpose: purpose.trim(),
      });
      addToast(
        'success',
        `${room.name} booked for ${formatShortDate(date)}, ${start}–${end}`
      );
    }
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="booking-modal-title" className="modal-title">
            {editingBooking ? `Edit Time · ${room.name}` : `Book ${room.name}`}
          </h2>
          <div className="modal-header-right">
            <span className="esc-hint">Esc to close</span>
            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="modal-form" noValidate>
          <div className="form-group">
            <label htmlFor="booking-date" className="form-label">
              Date
            </label>
            <input
              id="booking-date"
              type="date"
              className={`input ${touched.date && errors.date ? 'input-error' : ''}`}
              value={date}
              min={today}
              max={maxDate}
              disabled={Boolean(editingBooking)}
              onChange={(e) => setDate(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, date: true }))}
            />
            {touched.date && errors.date && (
              <p className="field-error">
                <AlertCircle size={14} /> {errors.date}
              </p>
            )}
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="booking-start" className="form-label">
                Start time
              </label>
              <select
                id="booking-start"
                className={`input ${touched.time && errors.time ? 'input-error' : ''}`}
                value={start}
                onChange={(e) => setStart(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, time: true }))}
              >
                <option value="">Select start</option>
                {timeOptions.slice(0, -1).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="booking-end" className="form-label">
                End time
              </label>
              <select
                id="booking-end"
                className={`input ${touched.time && errors.time ? 'input-error' : ''}`}
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, time: true }))}
              >
                <option value="">Select end</option>
                {timeOptions.slice(1).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {touched.time && errors.time && (
            <p className="field-error time-field-error">
              <AlertCircle size={14} /> {errors.time}
            </p>
          )}

          <div className="form-group">
            <label htmlFor="booking-attendees" className="form-label">
              Attendees
            </label>
            <input
              id="booking-attendees"
              type="number"
              min={1}
              max={room.capacity}
              className={`input ${touched.attendees && errors.attendees ? 'input-error' : ''}`}
              value={attendees}
              disabled={Boolean(editingBooking)}
              onChange={(e) => setAttendees(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, attendees: true }))}
            />
            {touched.attendees && errors.attendees && (
              <p className="field-error">
                <AlertCircle size={14} /> {errors.attendees}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="booking-purpose" className="form-label">
              Purpose
            </label>
            <input
              id="booking-purpose"
              type="text"
              className={`input ${touched.purpose && errors.purpose ? 'input-error' : ''}`}
              placeholder="e.g. Study group for final exam"
              value={purpose}
              disabled={Boolean(editingBooking)}
              onChange={(e) => setPurpose(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, purpose: true }))}
            />
            {touched.purpose && errors.purpose && (
              <p className="field-error">
                <AlertCircle size={14} /> {errors.purpose}
              </p>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isInvalid}
            >
              Confirm
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
