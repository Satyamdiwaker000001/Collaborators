import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useAuthStore } from '@/features/auth/authStore';
import { useIdleSessionManager } from '@/features/auth/sessionManager';

export const AppLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuthStore();
  useIdleSessionManager();

  return (
    <div className="flex min-h-screen h-screen w-full bg-[#f2f2f0] dark:bg-[#0e0e10] text-[#111111] dark:text-stone-100 antialiased selection:bg-[#111111] selection:text-white dark:selection:bg-white dark:selection:text-[#111111] overflow-hidden transition-colors duration-200">
      {/* Fixed Left Sidebar with Deep Twilight Palette */}
      <Sidebar
        currentRole={user?.role}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0 h-full overflow-hidden">
        <Header
          user={user}
          onOpenSidebar={() => setSidebarOpen(true)}
          onLogout={logout}
        />

        <main className="flex-1 overflow-y-auto no-scrollbar overscroll-none px-6 py-6 lg:px-8 box-border">
          <div className="mx-auto max-w-7xl box-border">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
