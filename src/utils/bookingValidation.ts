import type { Booking, Room, Schedule } from '../types';
import {
  getCurrentMinutes,
  getDayOfWeek,
  getMaxDateString,
  getTodayString,
  timeToMinutes,
} from './dateTime';

export interface BookingValidationErrors {
  date?: string;
  time?: string;
  attendees?: string;
  purpose?: string;
}

export interface ValidateBookingInput {
  room: Room;
  allRooms: Room[];
  schedules: Schedule[];
  bookings: Booking[];
  date: string;
  start: string;
  end: string;
  attendees: number | string;
  purpose: string;
  excludeBookingId?: string;
}

export function validateBooking(input: ValidateBookingInput): BookingValidationErrors {
  const {
    room,
    allRooms,
    schedules,
    bookings,
    date,
    start,
    end,
    attendees,
    purpose,
    excludeBookingId,
  } = input;

  const errors: BookingValidationErrors = {};
  const today = getTodayString();
  const maxDate = getMaxDateString();

  // Rule 1 & 4: Date checks
  if (!date) {
    errors.date = 'Please select a date.';
  } else if (date < today) {
    errors.date = 'Date cannot be in the past.';
  } else if (date > maxDate) {
    errors.date = 'You can book up to 14 days ahead.';
  } else if (getDayOfWeek(date) === 0) {
    errors.date = 'This room is closed on Sundays.';
  }

  // Rule 2, 3, 4 (today time), 6, 7: Time checks
  if (!start || !end) {
    errors.time = 'Please select start and end times.';
  } else {
    const startMin = timeToMinutes(start);
    const endMin = timeToMinutes(end);
    const openMin = timeToMinutes(room.openTime);
    const closeMin = timeToMinutes(room.closeTime);

    if (startMin % 30 !== 0 || endMin % 30 !== 0) {
      errors.time = 'Times must be in 30-minute intervals.';
    } else if (endMin <= startMin) {
      errors.time = 'End time must be after start time.';
    } else if (startMin < openMin || endMin > closeMin) {
      errors.time = `Booking must be within room hours (${room.openTime}–${room.closeTime}).`;
    } else if (endMin - startMin < 30) {
      errors.time = 'Bookings must be at least 30 minutes.';
    } else if (endMin - startMin > 180) {
      errors.time = 'Bookings can last at most 3 hours.';
    } else if (date === today && startMin <= getCurrentMinutes()) {
      errors.time = 'Start time must be after the current time.';
    } else if (date && getDayOfWeek(date) !== 0) {
      // Rule 6: Check class schedules
      const dayOfWeek = getDayOfWeek(date);
      const roomSchedules = schedules.filter(
        (s) => s.roomId === room.id && s.dayOfWeek === dayOfWeek
      );
      const conflictingSchedule = roomSchedules.find((s) => {
        const sStart = timeToMinutes(s.start);
        const sEnd = timeToMinutes(s.end);
        return startMin < sEnd && sStart < endMin;
      });

      if (conflictingSchedule) {
        errors.time = `Overlaps ${conflictingSchedule.title} (${conflictingSchedule.start}–${conflictingSchedule.end}).`;
      } else {
        // Rule 6 & 7: Check user's existing bookings on the same date
        const sameDayBookings = bookings.filter(
          (b) => b.date === date && b.id !== excludeBookingId
        );

        const sameRoomConflict = sameDayBookings.find((b) => {
          if (b.roomId !== room.id) return false;
          const bStart = timeToMinutes(b.start);
          const bEnd = timeToMinutes(b.end);
          return startMin < bEnd && bStart < endMin;
        });

        if (sameRoomConflict) {
          errors.time = `Overlaps your booking (${sameRoomConflict.start}–${sameRoomConflict.end}).`;
        } else {
          const otherRoomConflict = sameDayBookings.find((b) => {
            if (b.roomId === room.id) return false;
            const bStart = timeToMinutes(b.start);
            const bEnd = timeToMinutes(b.end);
            return startMin < bEnd && bStart < endMin;
          });

          if (otherRoomConflict) {
            const otherRoom = allRooms.find((r) => r.id === otherRoomConflict.roomId);
            const roomLabel = otherRoom ? otherRoom.code : `Room ${otherRoomConflict.roomId}`;
            errors.time = `You already have a booking in ${roomLabel} at this time.`;
          }
        }
      }
    }
  }

  // Rule 5: Attendees
  const numAttendees = typeof attendees === 'string' ? Number(attendees) : attendees;
  if (!attendees || Number.isNaN(numAttendees) || !Number.isInteger(numAttendees) || numAttendees < 1) {
    errors.attendees = 'At least 1 attendee is required.';
  } else if (numAttendees > room.capacity) {
    errors.attendees = `This room fits ${room.capacity} people.`;
  }

  // Rule 8: Purpose
  const trimmedPurpose = purpose.trim();
  if (trimmedPurpose.length < 3 || trimmedPurpose.length > 100) {
    errors.purpose = 'Add a purpose (3–100 characters).';
  }

  return errors;
}

export function hasValidationErrors(errors: BookingValidationErrors): boolean {
  return Boolean(errors.date || errors.time || errors.attendees || errors.purpose);
}
