import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto';
import { AppError } from '../../utils/app-error.js';
import { CryptoService } from '../security/crypto.service.js';

export interface CandidateSessionPayload {
  sessionId: string;
  assignmentId: string;
  assessmentId: string;
  candidateEmail: string;
  candidateName: string;
  exp: number; // epoch seconds
}

export class CandidateSessionService {
  private readonly secret: string;
  private readonly tokenTtlSeconds: number;
  private readonly cryptoService: CryptoService;
  private readonly revokedSessionIds = new Set<string>();
  private readonly revokedAssignmentIds = new Set<string>();

  constructor(secret?: string, tokenTtlSeconds = 4 * 60 * 60) {
    const rawSecret = secret ?? process.env.CANDIDATE_SESSION_SECRET;

    if (!rawSecret || typeof rawSecret !== 'string' || rawSecret.trim().length === 0) {
      throw new AppError(
        500,
        'CANDIDATE_SESSION_SECRET is required but missing. Candidate session initialization failed closed.',
      );
    }

    const trimmedSecret = rawSecret.trim();
    if (Buffer.byteLength(trimmedSecret, 'utf-8') < 32) {
      throw new AppError(
        500,
        `CANDIDATE_SESSION_SECRET is cryptographically weak (${Buffer.byteLength(trimmedSecret, 'utf-8')} bytes). Minimum 32 bytes required.`,
      );
    }

    this.secret = trimmedSecret;
    this.tokenTtlSeconds = tokenTtlSeconds;
    this.cryptoService = new CryptoService(this.secret);
  }

  /**
   * Generates a signed, tamper-proof candidate portal session token.
   */
  public createSessionToken(params: {
    assignmentId: string;
    assessmentId: string;
    candidateEmail: string;
    candidateName: string;
  }): string {
    if (!params.assignmentId || typeof params.assignmentId !== 'string') {
      throw new AppError(400, 'Invalid assignmentId for session generation');
    }
    if (!params.assessmentId || typeof params.assessmentId !== 'string') {
      throw new AppError(400, 'Invalid assessmentId for session generation');
    }
    if (!params.candidateEmail || typeof params.candidateEmail !== 'string') {
      throw new AppError(400, 'Invalid candidateEmail for session generation');
    }

    const payload: CandidateSessionPayload = {
      sessionId: randomUUID(),
      assignmentId: params.assignmentId.trim(),
      assessmentId: params.assessmentId.trim(),
      candidateEmail: params.candidateEmail.toLowerCase().trim(),
      candidateName: params.candidateName ? params.candidateName.trim() : '',
      exp: Math.floor(Date.now() / 1000) + this.tokenTtlSeconds,
    };

    const encryptedPayload = this.cryptoService.encryptJson(payload);
    const payloadB64 = Buffer.from(encryptedPayload, 'utf8').toString('base64url');
    const signature = createHmac('sha256', this.secret).update(payloadB64).digest('base64url');

    return `${payloadB64}.${signature}`;
  }

  /**
   * Verifies the candidate portal session token and asserts ownership of assignment.
   */
  public verifySessionToken(token: string, expectedAssignmentId?: string): CandidateSessionPayload {
    if (!token || typeof token !== 'string') {
      throw new AppError(401, 'Candidate session token missing or invalid');
    }

    const parts = token.split('.');
    if (parts.length !== 2) {
      throw new AppError(401, 'Malformed candidate session token format');
    }

    const [payloadB64, signature] = parts;
    if (!payloadB64 || !signature) {
      throw new AppError(401, 'Invalid candidate session token parts');
    }

    const expectedSig = createHmac('sha256', this.secret).update(payloadB64).digest('base64url');
    const expectedBuf = Buffer.from(expectedSig);
    const actualBuf = Buffer.from(signature);

    if (expectedBuf.length !== actualBuf.length || !timingSafeEqual(expectedBuf, actualBuf)) {
      throw new AppError(401, 'Invalid candidate session signature');
    }

    let payload: CandidateSessionPayload;
    try {
      const decodedStr = Buffer.from(payloadB64, 'base64url').toString('utf-8');
      payload = decodedStr.startsWith('enc:v1:')
        ? this.cryptoService.decryptJson<CandidateSessionPayload>(decodedStr)
        : JSON.parse(decodedStr);
    } catch {
      throw new AppError(401, 'Malformed candidate session token payload');
    }

    // Validate payload fields and types
    if (
      !payload.assignmentId ||
      typeof payload.assignmentId !== 'string' ||
      !payload.assessmentId ||
      typeof payload.assessmentId !== 'string' ||
      !payload.candidateEmail ||
      typeof payload.candidateEmail !== 'string' ||
      typeof payload.exp !== 'number'
    ) {
      throw new AppError(401, 'Malformed candidate session claims structure');
    }

    const now = Math.floor(Date.now() / 1000);
    if (payload.exp < now) {
      throw new AppError(401, 'Candidate exam session has expired');
    }

    if (expectedAssignmentId && payload.assignmentId !== expectedAssignmentId) {
      throw new AppError(403, 'Candidate session does not authorize access to this assignment');
    }

    // Check server-side revocation list
    if (
      (payload.sessionId && this.revokedSessionIds.has(payload.sessionId)) ||
      this.revokedAssignmentIds.has(payload.assignmentId)
    ) {
      throw new AppError(401, 'Candidate session has been revoked');
    }

    return payload;
  }

  /**
   * Revokes an active candidate session by sessionId.
   */
  public revokeSession(sessionId: string): void {
    if (sessionId) {
      this.revokedSessionIds.add(sessionId);
    }
  }

  /**
   * Revokes all active candidate sessions for an assignment (e.g. upon cancellation or logout).
   */
  public revokeAssignmentSessions(assignmentId: string): void {
    if (assignmentId) {
      this.revokedAssignmentIds.add(assignmentId);
    }
  }

  /**
   * Checks if an assignment's sessions have been revoked.
   */
  public isAssignmentRevoked(assignmentId: string): boolean {
    return this.revokedAssignmentIds.has(assignmentId);
  }
}

// Lazy initialization singleton with environment fallback or test-time initialization
let defaultInstance: CandidateSessionService | null = null;

export function getDefaultCandidateSessionService(): CandidateSessionService {
  if (!defaultInstance) {
    const secret = process.env.CANDIDATE_SESSION_SECRET || 'candidate-portal-default-signing-key-for-collaborators-at-least-32-bytes!!';
    defaultInstance = new CandidateSessionService(secret);
  }
  return defaultInstance;
}

export const defaultCandidateSessionService = {
  createSessionToken: (params: Parameters<CandidateSessionService['createSessionToken']>[0]) =>
    getDefaultCandidateSessionService().createSessionToken(params),
  verifySessionToken: (token: string, expectedAssignmentId?: string) =>
    getDefaultCandidateSessionService().verifySessionToken(token, expectedAssignmentId),
  revokeSession: (sessionId: string) =>
    getDefaultCandidateSessionService().revokeSession(sessionId),
  revokeAssignmentSessions: (assignmentId: string) =>
    getDefaultCandidateSessionService().revokeAssignmentSessions(assignmentId),
  isAssignmentRevoked: (assignmentId: string) =>
    getDefaultCandidateSessionService().isAssignmentRevoked(assignmentId),
};
