import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Search, Users, MapPin, Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Room } from '../types';

type SortOption = 'name-asc' | 'name-desc' | 'capacity-desc' | 'capacity-asc';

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

function formatRoomType(type: Room['type']): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

export function RoomsPage() {
  const { rooms, loading, error } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') ?? '';
  const [searchInput, setSearchInput] = useState(initialQuery);
  const debouncedQuery = searchParams.get('q') ?? '';
  const selectedBuilding = searchParams.get('building') ?? '';
  const minCapacityParam = searchParams.get('minCapacity') ?? '';
  const selectedFacilitiesParam = searchParams.get('facilities') ?? '';
  const sortParam = (searchParams.get('sort') as SortOption) || 'name-asc';

  const selectedFacilities = useMemo(
    () => (selectedFacilitiesParam ? selectedFacilitiesParam.split(',').filter(Boolean) : []),
    [selectedFacilitiesParam]
  );

  // Debounce search input -> URL param (300ms)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (searchInput.trim()) {
            next.set('q', searchInput.trim());
          } else {
            next.delete('q');
          }
          return next;
        },
        { replace: true }
      );
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, setSearchParams]);

  const buildings = useMemo(() => {
    const set = new Set(rooms.map((r) => r.building));
    return Array.from(set).sort();
  }, [rooms]);

  const allFacilities = useMemo(() => {
    const set = new Set<string>();
    rooms.forEach((r) => r.facilities.forEach((f) => set.add(f)));
    return Array.from(set);
  }, [rooms]);

  const updateParam = (key: string, value: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) {
          next.set(key, value);
        } else {
          next.delete(key);
        }
        return next;
      },
      { replace: true }
    );
  };

  const toggleFacility = (facility: string) => {
    const nextFacilities = selectedFacilities.includes(facility)
      ? selectedFacilities.filter((f) => f !== facility)
      : [...selectedFacilities, facility];
    updateParam('facilities', nextFacilities.join(','));
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams({}, { replace: true });
  };

  const filteredRooms = useMemo(() => {
    const q = debouncedQuery.toLowerCase();
    const minCap = minCapacityParam ? Number(minCapacityParam) : 0;

    const filtered = rooms.filter((room) => {
      if (q) {
        const matchName = room.name.toLowerCase().includes(q);
        const matchBuilding = room.building.toLowerCase().includes(q);
        const matchCode = room.code.toLowerCase().includes(q);
        if (!matchName && !matchBuilding && !matchCode) return false;
      }
      if (selectedBuilding && room.building !== selectedBuilding) {
        return false;
      }
      if (!Number.isNaN(minCap) && minCap > 0 && room.capacity < minCap) {
        return false;
      }
      if (selectedFacilities.length > 0) {
        const hasAll = selectedFacilities.every((f) => room.facilities.includes(f));
        if (!hasAll) return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      switch (sortParam) {
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'capacity-desc':
          return b.capacity - a.capacity;
        case 'capacity-asc':
          return a.capacity - b.capacity;
        case 'name-asc':
        default:
          return a.name.localeCompare(b.name);
      }
    });
  }, [rooms, debouncedQuery, selectedBuilding, minCapacityParam, selectedFacilities, sortParam]);

  if (loading) {
    return (
      <div className="page-container">
        <h1 className="page-title">Rooms</h1>
        <p className="muted-text">Loading rooms...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <h1 className="page-title">Rooms</h1>
        <div className="empty-state">
          <p>Failed to load rooms: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Rooms</h1>
      </div>

      <section className="filter-bar" aria-label="Search and filter rooms">
        <div className="filter-row">
          <div className="search-input-wrap">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              className="input search-input"
              placeholder="Search room or building..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search room or building"
            />
          </div>

          <select
            className="input select-input"
            value={selectedBuilding}
            onChange={(e) => updateParam('building', e.target.value)}
            aria-label="Filter by building"
          >
            <option value="">All buildings</option>
            {buildings.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <input
            type="number"
            min={1}
            className="input capacity-input"
            placeholder="Min. capacity"
            value={minCapacityParam}
            onChange={(e) => updateParam('minCapacity', e.target.value)}
            aria-label="Minimum capacity"
          />

          <select
            className="input select-input"
            value={sortParam}
            onChange={(e) => updateParam('sort', e.target.value)}
            aria-label="Sort rooms"
          >
            <option value="name-asc">Sort: Name (A–Z)</option>
            <option value="name-desc">Sort: Name (Z–A)</option>
            <option value="capacity-desc">Sort: Capacity (high–low)</option>
            <option value="capacity-asc">Sort: Capacity (low–high)</option>
          </select>
        </div>

        <div className="facilities-row">
          <div className="facilities-filter">
            <span className="filter-label">Facilities:</span>
            {allFacilities.map((f) => {
              const active = selectedFacilities.includes(f);
              return (
                <button
                  key={f}
                  type="button"
                  className={`pill-btn ${active ? 'active' : ''}`}
                  onClick={() => toggleFacility(f)}
                  aria-pressed={active}
                >
                  {formatFacility(f)}
                </button>
              );
            })}
          </div>
          <span className="rooms-count">
            {filteredRooms.length} {filteredRooms.length === 1 ? 'room' : 'rooms'}
          </span>
        </div>
      </section>

      {filteredRooms.length === 0 ? (
        <div className="empty-state">
          <p className="empty-title">No rooms match your search.</p>
          <button type="button" className="btn btn-secondary" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className="rooms-grid">
          {filteredRooms.map((room) => (
            <article
              key={room.id}
              className="room-card"
              onClick={() => navigate(`/rooms/${room.id}`)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate(`/rooms/${room.id}`);
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`View ${room.name}`}
            >
              <div className={`room-card-banner type-${room.type}`}>
                <span className="room-type-badge">{formatRoomType(room.type)}</span>
                <span className="room-code-watermark">{room.code}</span>
              </div>
              <div className="room-card-body">
                <h2 className="room-card-title">{room.name}</h2>
                <div className="room-card-meta">
                  <span>
                    <MapPin size={14} /> {room.building} · Floor {room.floor}
                  </span>
                  <span>
                    <Users size={14} /> {room.capacity} seats
                  </span>
                  <span>
                    <Layers size={14} /> {room.openTime}–{room.closeTime}
                  </span>
                </div>
                <div className="room-card-facilities">
                  {room.facilities.map((f) => (
                    <span key={f} className="facility-tag">
                      {formatFacility(f)}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
