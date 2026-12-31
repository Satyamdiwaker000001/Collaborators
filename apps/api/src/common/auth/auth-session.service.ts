import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { AppError } from '../../utils/app-error.js';
import { CryptoService } from '../security/crypto.service.js';
import { defaultCacheService } from '../../infrastructure/cache/cache.service.js';
import { SESSION_POLICY, isSessionManagedRole } from './session-rules.js';
import type { Role } from './roles.js';

const SESSION_ACTIVE_PREFIX = 'session:active:';
const SESSION_REVOKED_PREFIX = 'session:revoked:';
const SESSION_USER_PREFIX = 'session:user:';
const REVOKED_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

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

    const record: ActiveSessionRecord = {
      ...payload,
      lastActiveAt: now,
      userAgent: metadata?.userAgent?.slice(0, 255) || 'Unknown device',
      ipAddress: metadata?.ipAddress || 'Unknown IP',
      rememberMe: Boolean(metadata?.rememberMe),
    };
    this.activeSessions.set(sessionId, record);
    this.persistActiveSession(record);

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

  private persistActiveSession(record: ActiveSessionRecord): void {
    if (!defaultCacheService.isRedisBacked()) return;
    const ttlSeconds = Math.max(60, Math.ceil((record.expiresAt - Date.now()) / 1000));
    void (async () => {
      await defaultCacheService.set(`${SESSION_ACTIVE_PREFIX}${record.sessionId}`, record, ttlSeconds);
      const userKey = `${SESSION_USER_PREFIX}${record.userId}`;
      const existingIds = (await defaultCacheService.get<string[]>(userKey)) || [];
      if (!existingIds.includes(record.sessionId)) {
        await defaultCacheService.set(userKey, [...existingIds, record.sessionId], REVOKED_TTL_SECONDS);
      }
    })();
  }

  private async persistActiveSessionAsync(record: ActiveSessionRecord): Promise<void> {
    if (!defaultCacheService.isRedisBacked()) return;
    const ttlSeconds = Math.max(60, Math.ceil((record.expiresAt - Date.now()) / 1000));
    await defaultCacheService.set(`${SESSION_ACTIVE_PREFIX}${record.sessionId}`, record, ttlSeconds);
    const userKey = `${SESSION_USER_PREFIX}${record.userId}`;
    const existingIds = (await defaultCacheService.get<string[]>(userKey)) || [];
    if (!existingIds.includes(record.sessionId)) {
      await defaultCacheService.set(userKey, [...existingIds, record.sessionId], REVOKED_TTL_SECONDS);
    }
  }

  private async persistRevokedSessionAsync(sessionId: string, userId?: string): Promise<void> {
    if (!defaultCacheService.isRedisBacked()) return;
    await defaultCacheService.set(`${SESSION_REVOKED_PREFIX}${sessionId}`, true, REVOKED_TTL_SECONDS);
    await defaultCacheService.delete(`${SESSION_ACTIVE_PREFIX}${sessionId}`);
    if (userId) {
      const userKey = `${SESSION_USER_PREFIX}${userId}`;
      const existingIds = (await defaultCacheService.get<string[]>(userKey)) || [];
      const filtered = existingIds.filter((id) => id !== sessionId);
      if (filtered.length !== existingIds.length) {
        await defaultCacheService.set(userKey, filtered, REVOKED_TTL_SECONDS);
      }
    }
  }

  /**
   * Verifies a session token with Redis persistence fallback so sessions survive restarts.
   */
  public async verifySessionAsync(token: string): Promise<SessionVerificationResult> {
    const syncResult = this.verifySession(token);
    if (!syncResult.valid || !syncResult.payload) {
      return syncResult;
    }

    if (!defaultCacheService.isRedisBacked()) {
      return syncResult;
    }

    const { sessionId } = syncResult.payload;
    const isRevoked = await defaultCacheService.get<boolean>(`${SESSION_REVOKED_PREFIX}${sessionId}`);
    if (isRevoked) {
      this.revokedSessionIds.add(sessionId);
      this.activeSessions.delete(sessionId);
      return { valid: false, reason: 'Session has been revoked' };
    }

    const stored = await defaultCacheService.get<ActiveSessionRecord>(`${SESSION_ACTIVE_PREFIX}${sessionId}`);
    if (stored) {
      if (
        isSessionManagedRole(stored.role) &&
        Date.now() - stored.lastActiveAt > SESSION_POLICY.IDLE_TIMEOUT_MS
      ) {
        await this.revokeSessionAsync(sessionId, undefined);
        return { valid: false, reason: 'Session expired due to inactivity' };
      }
      stored.lastActiveAt = Date.now();
      this.activeSessions.set(sessionId, stored);
      const ttlSeconds = Math.max(60, Math.ceil((stored.expiresAt - Date.now()) / 1000));
      void defaultCacheService.set(`${SESSION_ACTIVE_PREFIX}${sessionId}`, stored, ttlSeconds);
    }

    return syncResult;
  }

  /**
   * Creates a session and awaits Redis persistence.
   */
  public async createSessionAsync(
    user: { id: string; email: string; role: Role },
    customTtlMs?: number,
    metadata?: SessionMetadata,
  ): Promise<{ token: string; payload: UserSessionPayload }> {
    if (SESSION_POLICY.SINGLE_SESSION_PER_USER && isSessionManagedRole(user.role)) {
      await this.revokeAllUserSessionsAsync(user.id);
    }
    const created = this.createSession(user, customTtlMs, metadata);
    const record = this.activeSessions.get(created.payload.sessionId);
    if (record) {
      await this.persistActiveSessionAsync(record);
    }
    return created;
  }

  /**
   * Lists all active sessions for a user across memory and Redis.
   */
  public async listUserSessionsAsync(userId: string): Promise<ActiveSessionRecord[]> {
    if (!defaultCacheService.isRedisBacked()) {
      return this.listUserSessions(userId);
    }

    const ids = (await defaultCacheService.get<string[]>(`${SESSION_USER_PREFIX}${userId}`)) || [];
    const now = Date.now();
    const validRecords: ActiveSessionRecord[] = [];
    const validIds: string[] = [];

    for (const id of ids) {
      const revoked = await defaultCacheService.get<boolean>(`${SESSION_REVOKED_PREFIX}${id}`);
      if (revoked) continue;
      const rec = await defaultCacheService.get<ActiveSessionRecord>(`${SESSION_ACTIVE_PREFIX}${id}`);
      if (rec && rec.expiresAt > now) {
        validRecords.push(rec);
        validIds.push(id);
        this.activeSessions.set(id, rec);
      }
    }

    if (validIds.length !== ids.length) {
      await defaultCacheService.set(`${SESSION_USER_PREFIX}${userId}`, validIds, REVOKED_TTL_SECONDS);
    }

    // Include any in-memory sessions not yet flushed
    for (const local of this.listUserSessions(userId)) {
      if (!validRecords.some((r) => r.sessionId === local.sessionId)) {
        validRecords.push(local);
      }
    }

    return validRecords.sort((a, b) => b.lastActiveAt - a.lastActiveAt);
  }

  /**
   * Refreshes an active session and awaits Redis persistence.
   */
  public async refreshSessionAsync(
    token: string,
    metadata?: SessionMetadata,
  ): Promise<{ token: string; payload: UserSessionPayload; ttlMs: number }> {
    const verification = await this.verifySessionAsync(token);
    if (!verification.valid || !verification.payload) {
      throw new AppError(401, verification.reason || 'Invalid or expired session');
    }

    const old = verification.payload;
    const existingRecord = this.activeSessions.get(old.sessionId);
    const rememberMe = metadata?.rememberMe ?? existingRecord?.rememberMe ?? false;
    const ttlMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : this.defaultTtlMs;

    await this.revokeSessionAsync(old.sessionId);

    const created = await this.createSessionAsync(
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
   * Revokes a session in both memory and Redis.
   */
  public async revokeSessionAsync(sessionId: string, requestingUserId?: string): Promise<boolean> {
    if (!sessionId) return false;
    let existing = this.activeSessions.get(sessionId);
    if (!existing && defaultCacheService.isRedisBacked()) {
      existing = (await defaultCacheService.get<ActiveSessionRecord>(`${SESSION_ACTIVE_PREFIX}${sessionId}`)) || undefined;
    }
    if (requestingUserId && existing && existing.userId !== requestingUserId) {
      throw AppError.forbidden('You can only revoke your own sessions');
    }
    this.revokedSessionIds.add(sessionId);
    const deleted = this.activeSessions.delete(sessionId);
    await this.persistRevokedSessionAsync(sessionId, existing?.userId);
    return deleted || Boolean(existing);
  }

  /**
   * Revokes all active sessions for a user in both memory and Redis.
   */
  public async revokeAllUserSessionsAsync(userId: string, exceptSessionId?: string): Promise<number> {
    const seen = new Set<string>();
    let revokedCount = 0;

    for (const [sessionId, record] of this.activeSessions.entries()) {
      if (record.userId === userId && sessionId !== exceptSessionId) {
        seen.add(sessionId);
        this.revokedSessionIds.add(sessionId);
        this.activeSessions.delete(sessionId);
        revokedCount++;
      }
    }

    if (defaultCacheService.isRedisBacked()) {
      const userKey = `${SESSION_USER_PREFIX}${userId}`;
      const ids = (await defaultCacheService.get<string[]>(userKey)) || [];
      const keepIds: string[] = [];
      for (const id of ids) {
        if (id === exceptSessionId) {
          keepIds.push(id);
          continue;
        }
        await defaultCacheService.set(`${SESSION_REVOKED_PREFIX}${id}`, true, REVOKED_TTL_SECONDS);
        await defaultCacheService.delete(`${SESSION_ACTIVE_PREFIX}${id}`);
        if (!seen.has(id)) {
          seen.add(id);
          revokedCount++;
        }
      }
      await defaultCacheService.set(userKey, keepIds, REVOKED_TTL_SECONDS);
    }

    return revokedCount;
  }

  /**
   * Revokes session by token in both memory and Redis.
   */
  public async revokeTokenAsync(token: string): Promise<boolean> {
    const result = await this.verifySessionAsync(token);
    if (result.valid && result.payload?.sessionId) {
      await this.revokeSessionAsync(result.payload.sessionId);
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
