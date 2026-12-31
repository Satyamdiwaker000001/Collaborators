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
    <div className="flex min-h-dvh h-dvh w-full bg-[#f6f5f1] dark:bg-[#0a0a0a] text-[#111111] dark:text-[#f5f5f5] antialiased selection:bg-[#111111] selection:text-white dark:selection:bg-white dark:selection:text-[#0a0a0a] overflow-hidden transition-colors duration-200">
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

        <main className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar overscroll-none px-4 py-4 sm:px-6 sm:py-6 lg:px-8 box-border">
          <div className="mx-auto max-w-7xl w-full min-w-0 box-border">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
