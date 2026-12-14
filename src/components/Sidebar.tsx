import { NavLink, useLocation } from 'react-router';
import {
  Building2,
  CalendarCheck,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar, upcomingCount } = useApp();
  const location = useLocation();
  const isRoomsActive =
    location.pathname === '/rooms' || location.pathname.startsWith('/rooms/');

  return (
    <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        {!sidebarCollapsed && (
          <div className="sidebar-brand">
            <span className="brand-dot" />
            <span className="brand-name">BinusSpace</span>
          </div>
        )}
        <button
          type="button"
          className="sidebar-toggle"
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
        >
          {sidebarCollapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
        </button>
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        <NavLink
          to="/rooms"
          className={() => `nav-item ${isRoomsActive ? 'active' : ''}`}
          data-tooltip="Rooms"
        >
          <Building2 size={20} className="nav-icon" />
          {!sidebarCollapsed && <span className="nav-label">Rooms</span>}
        </NavLink>

        <NavLink
          to="/my-bookings"
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          data-tooltip="My Bookings"
        >
          <CalendarCheck size={20} className="nav-icon" />
          {!sidebarCollapsed && <span className="nav-label">My Bookings</span>}
          {upcomingCount > 0 && (
            <span className={`nav-badge ${sidebarCollapsed ? 'badge-mini' : ''}`}>
              {upcomingCount}
            </span>
          )}
        </NavLink>
      </nav>
    </aside>
  );
}
