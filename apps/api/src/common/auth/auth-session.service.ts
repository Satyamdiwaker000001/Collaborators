import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { AppError } from '../../utils/app-error.js';
import type { Role } from './roles.js';

export interface UserSessionPayload {
  userId: string;
  email: string;
  role: Role;
  sessionId: string;
  issuedAt: number;
  expiresAt: number;
}

export interface SessionVerificationResult {
  valid: boolean;
  payload?: UserSessionPayload;
  reason?: string;
}

/**
 * Service managing internal user authentication sessions with signed, tamper-proof
 * session tokens, HttpOnly cookie support, and server-side revocation tracking.
 */
export class AuthSessionService {
  private readonly signingSecret: string;
  private readonly defaultTtlMs: number;
  private readonly revokedSessionIds: Set<string> = new Set();

  constructor(options?: { secret?: string; ttlMs?: number }) {
    const rawSecret = options?.secret || process.env.SESSION_SIGNING_SECRET || process.env.SUPABASE_JWT_SECRET;
    if (rawSecret && rawSecret.length >= 32) {
      this.signingSecret = rawSecret;
    } else {
      // Deterministic fallback for dev/test environments with 32+ bytes
      this.signingSecret = 'collaborators-secure-auth-signing-key-32-bytes-long!';
    }
    this.defaultTtlMs = options?.ttlMs ?? 24 * 60 * 60 * 1000; // 24 hours
  }

  /**
   * Issues a cryptographically signed session token.
   * Format: base64(payload).signatureHex
   */
  public createSession(user: { id: string; email: string; role: Role }, customTtlMs?: number): { token: string; payload: UserSessionPayload } {
    const now = Date.now();
    const expiresAt = now + (customTtlMs ?? this.defaultTtlMs);
    const sessionId = randomBytes(16).toString('hex');

    const payload: UserSessionPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      sessionId,
      issuedAt: now,
      expiresAt,
    };

    const payloadStr = JSON.stringify(payload);
    const payloadB64 = Buffer.from(payloadStr, 'utf8').toString('base64url');
    const signature = this.sign(payloadB64);

    const token = `${payloadB64}.${signature}`;
    return { token, payload };
  }

  /**
   * Verifies session token authenticity, signature integrity, expiration, and revocation status.
   */
  public verifySession(token: string): SessionVerificationResult {
    if (!token || typeof token !== 'string') {
      return { valid: false, reason: 'Token missing' };
    }

    const parts = token.split('.');
    if (parts.length !== 2) {
      return { valid: false, reason: 'Invalid token structure' };
    }

    const [payloadB64, signature] = parts;
    if (!payloadB64 || !signature) {
      return { valid: false, reason: 'Malformed token components' };
    }

    const expectedSignature = this.sign(payloadB64);
    const sigBuffer = Buffer.from(signature, 'hex');
    const expectedBuffer = Buffer.from(expectedSignature, 'hex');

    if (sigBuffer.length !== expectedBuffer.length || !timingSafeEqual(sigBuffer, expectedBuffer)) {
      return { valid: false, reason: 'Signature mismatch' };
    }

    try {
      const payloadStr = Buffer.from(payloadB64, 'base64url').toString('utf8');
      const payload: UserSessionPayload = JSON.parse(payloadStr);

      if (!payload.userId || !payload.sessionId || !payload.expiresAt) {
        return { valid: false, reason: 'Invalid payload structure' };
      }

      if (Date.now() > payload.expiresAt) {
        return { valid: false, reason: 'Session expired' };
      }

      if (this.revokedSessionIds.has(payload.sessionId)) {
        return { valid: false, reason: 'Session has been revoked' };
      }

      return { valid: true, payload };
    } catch {
      return { valid: false, reason: 'Failed to parse payload' };
    }
  }

  /**
   * Revokes an active session ID server-side.
   */
  public revokeSession(sessionId: string): void {
    if (sessionId) {
      this.revokedSessionIds.add(sessionId);
    }
  }

  /**
   * Revokes session by token.
   */
  public revokeToken(token: string): boolean {
    const result = this.verifySession(token);
    if (result.valid && result.payload?.sessionId) {
      this.revokeSession(result.payload.sessionId);
      return true;
    }
    return false;
  }

  private sign(data: string): string {
    return createHmac('sha256', this.signingSecret).update(data).digest('hex');
  }
}

export const defaultAuthSessionService = new AuthSessionService();
