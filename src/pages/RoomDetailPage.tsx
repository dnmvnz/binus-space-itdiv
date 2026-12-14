import { type DragEvent, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  GripVertical,
  HelpCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Booking } from '../types';
import {
  addDays,
  formatDisplayDate,
  formatShortDate,
  getDayOfWeek,
  getMaxDateString,
  getTodayString,
  isBookingUpcoming,
  minutesToTime,
  timeToMinutes,
} from '../utils/dateTime';
import { hasValidationErrors, validateBooking } from '../utils/bookingValidation';
import { BookingModal } from '../components/BookingModal';

const SLOT_HEIGHT = 32; // px per 30-minute slot

const FACILITY_LABELS: Record<string, string> = {
  projector: 'Projector',
  whiteboard: 'Whiteboard',
  ac: 'AC',
  pcs: 'PCs',
  'sound-system': 'Sound system',
};

function formatFacility(f: string): string {
  return FACILITY_LABELS[f] ?? f.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function RoomDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { rooms, schedules, bookings, loading, updateBookingTime, addToast } = useApp();

  const today = getTodayString();
  const maxDate = getMaxDateString();
  const [selectedDate, setSelectedDate] = useState<string>(today);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialStart, setModalInitialStart] = useState<string>('');
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);

  // Drag-and-drop state
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const [draggingBooking, setDraggingBooking] = useState<Booking | null>(null);
  const [dragPreviewStart, setDragPreviewStart] = useState<string | null>(null);

  const room = useMemo(
    () => rooms.find((r) => String(r.id) === id),
    [rooms, id]
  );

  const dayOfWeek = getDayOfWeek(selectedDate);
  const isSunday = dayOfWeek === 0;

  const roomSchedules = useMemo(() => {
    if (!room || isSunday) return [];
    return schedules.filter(
      (s) => s.roomId === room.id && s.dayOfWeek === dayOfWeek
    );
  }, [room, schedules, dayOfWeek, isSunday]);

  const roomBookings = useMemo(() => {
    if (!room || isSunday) return [];
    return bookings.filter(
      (b) => b.roomId === room.id && b.date === selectedDate
    );
  }, [room, bookings, selectedDate, isSunday]);

  const timeSlots = useMemo(() => {
    if (!room) return [];
    const openMin = timeToMinutes(room.openTime);
    const closeMin = timeToMinutes(room.closeTime);
    const slots: string[] = [];
    for (let m = openMin; m < closeMin; m += 30) {
      slots.push(minutesToTime(m));
    }
    return slots;
  }, [room]);

  if (loading) {
    return (
      <div className="page-container">
        <p className="muted-text">Loading room details...</p>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="page-container not-found-page">
        <div className="not-found-card">
          <HelpCircle size={48} className="not-found-icon" />
          <h1>Room not found</h1>
          <p className="muted-text">There is no room with ID {id}.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate('/rooms')}
          >
            Back to rooms
          </button>
        </div>
      </div>
    );
  }

  const openMin = timeToMinutes(room.openTime);
  const closeMin = timeToMinutes(room.closeTime);

  const openNewBookingModal = (startTime = '') => {
    setEditingBooking(null);
    setModalInitialStart(startTime);
    setModalOpen(true);
  };

  const openEditTimeModal = (booking: Booking) => {
    setEditingBooking(booking);
    setModalInitialStart('');
    setModalOpen(true);
  };

  const computeDropStart = (clientY: number, durationMin: number): string => {
    if (!timelineRef.current) return room.openTime;
    const rect = timelineRef.current.getBoundingClientRect();
    const offsetY = clientY - rect.top;
    const slotIdx = Math.max(
      0,
      Math.min(
        Math.floor(offsetY / SLOT_HEIGHT),
        Math.floor((closeMin - openMin - durationMin) / 30)
      )
    );
    return minutesToTime(openMin + slotIdx * 30);
  };

  const handleDragStart = (e: DragEvent<HTMLDivElement>, booking: Booking) => {
    setDraggingBooking(booking);
    setDragPreviewStart(booking.start);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', booking.id);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (!draggingBooking) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const durationMin =
      timeToMinutes(draggingBooking.end) - timeToMinutes(draggingBooking.start);
    const nextStart = computeDropStart(e.clientY, durationMin);
    if (nextStart !== dragPreviewStart) {
      setDragPreviewStart(nextStart);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!draggingBooking) return;
    const durationMin =
      timeToMinutes(draggingBooking.end) - timeToMinutes(draggingBooking.start);
    const newStart = computeDropStart(e.clientY, durationMin);
    const newEnd = minutesToTime(timeToMinutes(newStart) + durationMin);

    setDraggingBooking(null);
    setDragPreviewStart(null);

    if (newStart === draggingBooking.start) return;

    const errors = validateBooking({
      room,
      allRooms: rooms,
      schedules,
      bookings,
      date: draggingBooking.date,
      start: newStart,
      end: newEnd,
      attendees: draggingBooking.attendees,
      purpose: draggingBooking.purpose,
      excludeBookingId: draggingBooking.id,
    });

    if (hasValidationErrors(errors)) {
      const msg =
        errors.time || errors.date || 'Cannot move booking to this time.';
      addToast('error', `Can't move here: ${msg}`);
      return;
    }

    updateBookingTime(draggingBooking.id, newStart, newEnd);
    addToast(
      'success',
      `Booking moved to ${formatShortDate(draggingBooking.date)}, ${newStart}–${newEnd}`
    );
  };

  const handleDragEnd = () => {
    setDraggingBooking(null);
    setDragPreviewStart(null);
  };

  return (
    <div className="page-container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/rooms" className="breadcrumb-link">
          Rooms
        </Link>
        <span className="breadcrumb-sep">/</span>
        <span>{room.name}</span>
      </nav>

      <h1 className="page-title">{room.name}</h1>

      <div className="detail-layout">
        <aside className="room-info-card">
          <h2 className="section-subtitle">Room info</h2>
          <dl className="info-list">
            <div className="info-row">
              <dt>Building</dt>
              <dd>
                {room.building}, Floor {room.floor}
              </dd>
            </div>
            <div className="info-row">
              <dt>Type</dt>
              <dd className="capitalize">{room.type}</dd>
            </div>
            <div className="info-row">
              <dt>Capacity</dt>
              <dd>{room.capacity} people</dd>
            </div>
            <div className="info-row">
              <dt>Hours</dt>
              <dd>
                {room.openTime}–{room.closeTime}, Mon–Sat
              </dd>
            </div>
            <div className="info-row">
              <dt>Facilities</dt>
              <dd>{room.facilities.map(formatFacility).join(', ')}</dd>
            </div>
          </dl>

          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={() => openNewBookingModal('')}
          >
            Book this room
          </button>
        </aside>

        <section className="timeline-card" aria-label="Room schedule timeline">
          <div className="timeline-toolbar">
            <div className="date-nav">
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSelectedDate((d) => addDays(d, -1))}
                disabled={selectedDate <= today}
                aria-label="Previous day"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="selected-date-label">
                {formatDisplayDate(selectedDate)}
              </span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSelectedDate((d) => addDays(d, 1))}
                disabled={selectedDate >= maxDate}
                aria-label="Next day"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <input
              type="date"
              className="input date-picker-inline"
              value={selectedDate}
              min={today}
              max={maxDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              aria-label="Select date"
            />
          </div>

          {isSunday ? (
            <div className="closed-banner">
              <Clock size={28} />
              <p className="closed-title">Closed</p>
              <p className="muted-text">This room is closed on Sundays.</p>
            </div>
          ) : (
            <>
              <div className="timeline-grid-wrap">
                <div className="timeline-hours">
                  {timeSlots.map((slot) => (
                    <div
                      key={slot}
                      className="timeline-hour-label"
                      style={{ height: `${SLOT_HEIGHT}px` }}
                    >
                      {slot.endsWith(':00') ? slot : ''}
                    </div>
                  ))}
                </div>

                <div
                  ref={timelineRef}
                  className="timeline-slots"
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                >
                  {timeSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className={`timeline-slot-row ${
                        slot.endsWith(':00') ? 'hour-start' : 'half-hour'
                      }`}
                      style={{ height: `${SLOT_HEIGHT}px` }}
                      onClick={() => openNewBookingModal(slot)}
                      title={`Book from ${slot}`}
                    >
                      <span className="slot-hover-hint">+ Book {slot}</span>
                    </button>
                  ))}

                  {/* Class schedules (from data) */}
                  {roomSchedules.map((s) => {
                    const startMin = timeToMinutes(s.start);
                    const endMin = timeToMinutes(s.end);
                    const top = ((startMin - openMin) / 30) * SLOT_HEIGHT;
                    const height = ((endMin - startMin) / 30) * SLOT_HEIGHT;
                    return (
                      <div
                        key={s.id}
                        className="timeline-block block-class"
                        style={{ top: `${top}px`, height: `${height}px` }}
                      >
                        <span className="block-title">
                          {s.title} · {s.start}–{s.end}
                        </span>
                      </div>
                    );
                  })}

                  {/* User bookings */}
                  {roomBookings.map((b) => {
                    const startMin = timeToMinutes(b.start);
                    const endMin = timeToMinutes(b.end);
                    const top = ((startMin - openMin) / 30) * SLOT_HEIGHT;
                    const height = ((endMin - startMin) / 30) * SLOT_HEIGHT;
                    const canMove = isBookingUpcoming(b);
                    const isDragging = draggingBooking?.id === b.id;

                    return (
                      <div
                        key={b.id}
                        className={`timeline-block block-booking ${
                          isDragging ? 'is-dragging' : ''
                        } ${canMove ? 'is-draggable' : ''}`}
                        style={{ top: `${top}px`, height: `${height}px` }}
                        draggable={canMove}
                        onDragStart={(e) => canMove && handleDragStart(e, b)}
                        onDragEnd={handleDragEnd}
                      >
                        <div className="block-booking-content">
                          {canMove && (
                            <GripVertical size={14} className="drag-grip" />
                          )}
                          <span className="block-title">
                            Your booking · {b.purpose} · {b.start}–{b.end}
                          </span>
                        </div>
                        {canMove && (
                          <button
                            type="button"
                            className="btn-edit-time"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditTimeModal(b);
                            }}
                          >
                            <Edit3 size={12} /> Edit time
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {/* Drag drop preview */}
                  {draggingBooking && dragPreviewStart && (
                    <div
                      className="timeline-block block-drop-preview"
                      style={{
                        top: `${
                          ((timeToMinutes(dragPreviewStart) - openMin) / 30) *
                          SLOT_HEIGHT
                        }px`,
                        height: `${
                          ((timeToMinutes(draggingBooking.end) -
                            timeToMinutes(draggingBooking.start)) /
                            30) *
                          SLOT_HEIGHT
                        }px`,
                      }}
                    >
                      <span className="block-title">
                        Drop: {dragPreviewStart}–
                        {minutesToTime(
                          timeToMinutes(dragPreviewStart) +
                            (timeToMinutes(draggingBooking.end) -
                              timeToMinutes(draggingBooking.start))
                        )}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="timeline-legend">
                <span className="legend-item">
                  <span className="legend-swatch swatch-class" /> Class (from data)
                </span>
                <span className="legend-item">
                  <span className="legend-swatch swatch-booking" /> Your booking
                </span>
                <span className="legend-item">
                  <span className="legend-swatch swatch-free" /> Free: click to book
                </span>
              </div>
            </>
          )}
        </section>
      </div>

      {modalOpen && (
        <BookingModal
          room={room}
          initialDate={selectedDate}
          initialStart={modalInitialStart}
          editingBooking={editingBooking}
          onClose={() => setModalOpen(false)}
        />
      )}
    </div>
  );
}
