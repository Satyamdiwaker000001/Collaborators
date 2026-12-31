import React from 'react';
import { AppProviders } from './app/providers/AppProviders';
import { AppRouter } from './app/router';
import { SessionIdleGuard } from './components/shared/SessionIdleGuard';
import './index.css';

export const App: React.FC = () => {
  return (
    <AppProviders>
      <SessionIdleGuard />
      <AppRouter />
    </AppProviders>
  );
};

