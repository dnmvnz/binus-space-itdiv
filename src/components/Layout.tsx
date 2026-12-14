import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { ToastContainer } from './ToastContainer';

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content">{children}</main>
      <ToastContainer />
    </div>
  );
}
