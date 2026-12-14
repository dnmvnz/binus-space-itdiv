export type RoomType = 'classroom' | 'lab' | 'meeting' | 'auditorium';

export interface Room {
  id: number;
  code: string;
  name: string;
  building: string;
  floor: number;
  type: RoomType;
  capacity: number;
  facilities: string[];
  openTime: string;
  closeTime: string;
}

export interface Schedule {
  id: string;
  roomId: number;
  dayOfWeek: number; // 1 = Monday ... 6 = Saturday, 0 = Sunday (closed)
  start: string; // HH:mm
  end: string; // HH:mm
  title: string;
}

export interface DbData {
  rooms: Room[];
  schedules: Schedule[];
}

export interface Booking {
  id: string;
  roomId: number;
  date: string; // YYYY-MM-DD
  start: string; // HH:mm
  end: string; // HH:mm
  attendees: number;
  purpose: string;
  createdAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
