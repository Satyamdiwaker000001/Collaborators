import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';

if (import.meta.env.PROD) {
  // Enforce HTTPS on production origins (never on localhost)
  if (
    window.location.protocol === 'http:' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    window.location.replace(
      `https://${window.location.host}${window.location.pathname}${window.location.search}${window.location.hash}`,
    );
  }

  // Block browser Back / Forward navigation buttons across all pages
  window.history.pushState(null, '', window.location.href);
  window.addEventListener('popstate', () => {
    window.history.pushState(null, '', window.location.href);
  });

  // Prevent iframe embedding / clickjacking clones
  if (window.top && window.top !== window.self) {
    try {
      window.top.location.href = window.self.location.href;
    } catch {
      document.documentElement.innerHTML = '';
    }
  }

  const isEditable = (target: EventTarget | null): boolean => {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
  };

  // Discourage casual copying & inspection while keeping forms usable
  document.addEventListener('contextmenu', (e) => {
    if (!isEditable(e.target)) e.preventDefault();
  });

  document.addEventListener('copy', (e) => {
    if (!isEditable(e.target)) e.preventDefault();
  });

  document.addEventListener('dragstart', (e) => {
    if (e.target instanceof HTMLImageElement) e.preventDefault();
  });

  document.addEventListener('keydown', (e) => {
    const key = typeof e.key === 'string' ? e.key.toLowerCase() : '';
    if (!key) return;
    const blockedShortcut =
      key === 'f12' ||
      (e.ctrlKey && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
      (e.ctrlKey && (key === 'u' || key === 's'));
    if (blockedShortcut) {
      e.preventDefault();
    }
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
