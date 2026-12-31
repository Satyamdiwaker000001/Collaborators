import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeState {
  theme: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

const getSystemTheme = (): 'light' | 'dark' => {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const isPublicLightRoute = (pathname?: string): boolean => {
  if (typeof window === 'undefined' && !pathname) return false;
  const path = (pathname ?? window.location.pathname).replace(/\/+$/, '') || '/';
  return path === '/' || path === '/login';
};

const applyThemeToDOM = (resolved: 'light' | 'dark', forceRespectRoute = true) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const effective = forceRespectRoute && isPublicLightRoute() ? 'light' : resolved;
  if (effective === 'dark') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }
};

export const syncThemeForRoute = (pathname?: string) => {
  if (typeof document === 'undefined') return;
  if (isPublicLightRoute(pathname)) {
    applyThemeToDOM('light', false);
  } else {
    const state = useThemeStore.getState();
    const resolved = state.theme === 'system' ? getSystemTheme() : state.theme;
    applyThemeToDOM(resolved, false);
  }
};

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'system',
      resolvedTheme: getSystemTheme(),
      setTheme: (theme: ThemeMode) => {
        const resolved = theme === 'system' ? getSystemTheme() : theme;
        applyThemeToDOM(resolved);
        set({ theme, resolvedTheme: resolved });
      },
      toggleTheme: () => {
        const current = get().resolvedTheme;
        const next = current === 'dark' ? 'light' : 'dark';
        applyThemeToDOM(next);
        set({ theme: next, resolvedTheme: next });
      },
    }),
    {
      name: 'collaborators-theme-storage',
      onRehydrateStorage: () => (state) => {
        if (state) {
          const resolved = state.theme === 'system' ? getSystemTheme() : state.theme;
          state.resolvedTheme = resolved;
          applyThemeToDOM(resolved);
        }
      },
    }
  )
);

// Listen to system theme changes dynamically if on 'system' mode
if (typeof window !== 'undefined') {
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  mediaQuery.addEventListener('change', (e) => {
    const current = useThemeStore.getState();
    if (current.theme === 'system') {
      const resolved = e.matches ? 'dark' : 'light';
      applyThemeToDOM(resolved);
      useThemeStore.setState({ resolvedTheme: resolved });
    }
  });

  // Initial immediate application
  const currentTheme = useThemeStore.getState().theme;
  const initialResolved: 'light' | 'dark' =
    currentTheme === 'system' ? getSystemTheme() : currentTheme;
  applyThemeToDOM(initialResolved);
}
