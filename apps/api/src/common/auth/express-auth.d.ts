import type { AuthenticatedUser } from './principal.js';

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      sessionId?: string;
      sessionExpiresAt?: number;
    }
  }
}

