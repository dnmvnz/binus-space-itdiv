import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Booking, DbData, Room, Schedule, ToastMessage } from '../types';
import { isBookingUpcoming } from '../utils/dateTime';

const BOOKINGS_STORAGE_KEY = 'binusspace_bookings';
const SIDEBAR_STORAGE_KEY = 'binusspace_sidebar_collapsed';

interface AppContextValue {
  rooms: Room[];
  schedules: Schedule[];
  loading: boolean;
  error: string | null;
  bookings: Booking[];
  upcomingCount: number;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  addBooking: (booking: Omit<Booking, 'id' | 'createdAt'>) => Booking;
  updateBookingTime: (id: string, start: string, end: string) => void;
  cancelBooking: (id: string) => void;
  toasts: ToastMessage[];
  addToast: (type: ToastMessage['type'], message: string) => void;
  removeToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function loadBookingsFromStorage(): Booking[] {
  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as Booking[];
    }
    return [];
  } catch {
    return [];
  }
}

function loadSidebarFromStorage(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<Booking[]>(loadBookingsFromStorage);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(loadSidebarFromStorage);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      try {
        setLoading(true);
        const res = await fetch('/data/db.json');
        if (!res.ok) {
          throw new Error(`Failed to load data (${res.status})`);
        }
        const data = (await res.json()) as DbData;
        if (!cancelled) {
          setRooms(data.rooms ?? []);
          setSchedules(data.schedules ?? []);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load data');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    fetchData();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
    } catch {
      // Ignore storage quota errors
    }
  }, [bookings]);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      window.setTimeout(() => {
        removeToast(id);
      }, 4000);
    },
    [removeToast]
  );

  const addBooking = useCallback((input: Omit<Booking, 'id' | 'createdAt'>): Booking => {
    const newBooking: Booking = {
      ...input,
      id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    setBookings((prev) => [...prev, newBooking]);
    return newBooking;
  }, []);

  const updateBookingTime = useCallback((id: string, start: string, end: string) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, start, end } : b))
    );
  }, []);

  const cancelBooking = useCallback((id: string) => {
    setBookings((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const upcomingCount = useMemo(
    () => bookings.filter(isBookingUpcoming).length,
    [bookings]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      rooms,
      schedules,
      loading,
      error,
      bookings,
      upcomingCount,
      sidebarCollapsed,
      toggleSidebar,
      addBooking,
      updateBookingTime,
      cancelBooking,
      toasts,
      addToast,
      removeToast,
    }),
    [
      rooms,
      schedules,
      loading,
      error,
      bookings,
      upcomingCount,
      sidebarCollapsed,
      toggleSidebar,
      addBooking,
      updateBookingTime,
      cancelBooking,
      toasts,
      addToast,
      removeToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
