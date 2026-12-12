import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { AppError } from '../../utils/app-error.js';
import { CryptoService } from '../security/crypto.service.js';
import { SESSION_POLICY, isSessionManagedRole } from './session-rules.js';
import type { Role } from './roles.js';

export interface UserSessionPayload {
  userId: string;
  email: string;
  role: Role;
  sessionId: string;
  issuedAt: number;
  expiresAt: number;
}

export interface SessionMetadata {
  userAgent?: string | undefined;
  ipAddress?: string | undefined;
  rememberMe?: boolean | undefined;
}

export interface ActiveSessionRecord {
  sessionId: string;
  userId: string;
  email: string;
  role: Role;
  issuedAt: number;
  lastActiveAt: number;
  expiresAt: number;
  userAgent: string;
  ipAddress: string;
  rememberMe: boolean;
}

export interface SessionVerificationResult {
  valid: boolean;
  payload?: UserSessionPayload;
  reason?: string;
}

/**
 * Service managing internal user authentication sessions with signed, tamper-proof
 * session tokens, HttpOnly cookie support, active device tracking, refresh, and server-side revocation.
 */
export class AuthSessionService {
  private readonly signingSecret: string;
  private readonly defaultTtlMs: number;
  private readonly cryptoService: CryptoService;
  private readonly revokedSessionIds: Set<string> = new Set();
  private readonly activeSessions: Map<string, ActiveSessionRecord> = new Map();

  constructor(options?: { secret?: string; ttlMs?: number }) {
    const rawSecret = options?.secret || process.env.SESSION_SIGNING_SECRET || process.env.SUPABASE_JWT_SECRET;
    if (rawSecret && rawSecret.length >= 32) {
      this.signingSecret = rawSecret;
    } else if (process.env.NODE_ENV === 'production') {
      throw new Error('SESSION_SIGNING_SECRET or SUPABASE_JWT_SECRET (min 32 chars) must be set in production');
    } else {
      // Ephemeral random key for dev/test when no env secret is provided (never hardcoded)
      this.signingSecret = randomBytes(32).toString('hex');
    }
    this.defaultTtlMs = options?.ttlMs ?? 24 * 60 * 60 * 1000; // 24 hours
    this.cryptoService = new CryptoService(this.signingSecret);
  }

  /**
   * Issues a cryptographically signed session token and registers the active session.
   * Format: base64(payload).signatureHex
   */
  public createSession(
    user: { id: string; email: string; role: Role },
    customTtlMs?: number,
    metadata?: SessionMetadata,
  ): { token: string; payload: UserSessionPayload } {
    this.pruneExpiredSessions();
    if (SESSION_POLICY.SINGLE_SESSION_PER_USER && isSessionManagedRole(user.role)) {
      // Enforce single active session per Admin/Mentor/Developer user
      this.revokeAllUserSessions(user.id);
    }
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

    this.activeSessions.set(sessionId, {
      ...payload,
      lastActiveAt: now,
      userAgent: metadata?.userAgent?.slice(0, 255) || 'Unknown device',
      ipAddress: metadata?.ipAddress || 'Unknown IP',
      rememberMe: Boolean(metadata?.rememberMe),
    });

    const encryptedPayload = this.cryptoService.encryptJson(payload);
    const payloadB64 = Buffer.from(encryptedPayload, 'utf8').toString('base64url');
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
      const decodedStr = Buffer.from(payloadB64, 'base64url').toString('utf8');
      const payload: UserSessionPayload = decodedStr.startsWith('enc:v1:')
        ? this.cryptoService.decryptJson<UserSessionPayload>(decodedStr)
        : JSON.parse(decodedStr);

      if (!payload.userId || !payload.sessionId || !payload.expiresAt) {
        return { valid: false, reason: 'Invalid payload structure' };
      }

      if (Date.now() > payload.expiresAt) {
        return { valid: false, reason: 'Session expired' };
      }

      if (this.revokedSessionIds.has(payload.sessionId)) {
        return { valid: false, reason: 'Session has been revoked' };
      }

      const active = this.activeSessions.get(payload.sessionId);
      if (active) {
        if (
          isSessionManagedRole(active.role) &&
          Date.now() - active.lastActiveAt > SESSION_POLICY.IDLE_TIMEOUT_MS
        ) {
          this.revokeSession(payload.sessionId);
          return { valid: false, reason: 'Session expired due to inactivity' };
        }
        active.lastActiveAt = Date.now();
      }

      return { valid: true, payload };
    } catch {
      return { valid: false, reason: 'Failed to parse payload' };
    }
  }

  /**
   * Lists all active, non-expired sessions for a given user.
   */
  public listUserSessions(userId: string): ActiveSessionRecord[] {
    this.pruneExpiredSessions();
    const sessions: ActiveSessionRecord[] = [];
    for (const session of this.activeSessions.values()) {
      if (session.userId === userId && !this.revokedSessionIds.has(session.sessionId)) {
        sessions.push({ ...session });
      }
    }
    return sessions.sort((a, b) => b.lastActiveAt - a.lastActiveAt);
  }

  /**
   * Refreshes an active session by issuing a rotated token with an extended expiration.
   */
  public refreshSession(
    token: string,
    metadata?: SessionMetadata,
  ): { token: string; payload: UserSessionPayload; ttlMs: number } {
    const verification = this.verifySession(token);
    if (!verification.valid || !verification.payload) {
      throw new AppError(401, verification.reason || 'Invalid or expired session');
    }

    const old = verification.payload;
    const existingRecord = this.activeSessions.get(old.sessionId);
    const rememberMe = metadata?.rememberMe ?? existingRecord?.rememberMe ?? false;
    const ttlMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : this.defaultTtlMs;

    this.revokeSession(old.sessionId);

    const created = this.createSession(
      { id: old.userId, email: old.email, role: old.role },
      ttlMs,
      {
        userAgent: metadata?.userAgent || existingRecord?.userAgent,
        ipAddress: metadata?.ipAddress || existingRecord?.ipAddress,
        rememberMe,
      },
    );

    return { ...created, ttlMs };
  }

  /**
   * Revokes an active session ID server-side.
   */
  public revokeSession(sessionId: string, requestingUserId?: string): boolean {
    if (!sessionId) return false;
    const existing = this.activeSessions.get(sessionId);
    if (requestingUserId && existing && existing.userId !== requestingUserId) {
      throw AppError.forbidden('You can only revoke your own sessions');
    }
    this.revokedSessionIds.add(sessionId);
    return this.activeSessions.delete(sessionId) || Boolean(existing);
  }

  /**
   * Revokes all active sessions for a user, optionally keeping the current session.
   */
  public revokeAllUserSessions(userId: string, exceptSessionId?: string): number {
    let revokedCount = 0;
    for (const [sessionId, record] of this.activeSessions.entries()) {
      if (record.userId === userId && sessionId !== exceptSessionId) {
        this.revokedSessionIds.add(sessionId);
        this.activeSessions.delete(sessionId);
        revokedCount++;
      }
    }
    return revokedCount;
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

  private pruneExpiredSessions(): void {
    const now = Date.now();
    for (const [sessionId, record] of this.activeSessions.entries()) {
      if (now > record.expiresAt) {
        this.activeSessions.delete(sessionId);
      }
    }
  }

  private sign(data: string): string {
    return createHmac('sha256', this.signingSecret).update(data).digest('hex');
  }
}

export const defaultAuthSessionService = new AuthSessionService();
