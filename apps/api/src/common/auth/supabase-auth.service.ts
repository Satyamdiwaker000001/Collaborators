import {
  createHmac,
  createPublicKey,
  createVerify,
  timingSafeEqual,
  verify as cryptoVerify,
  type KeyObject,
} from 'node:crypto';
import { AppError } from '../../utils/app-error.js';
import { Roles, type Role } from './roles.js';
import { createAuthenticatedUser, type AuthenticatedUser, type UserAssignmentsInput } from './principal.js';

export interface SupabaseJwtPayload {
  sub: string;
  email?: string;
  role?: string; // Supabase system role: 'authenticated', 'anon', etc.
  iss?: string;
  aud?: string | string[];
  exp?: number;
  iat?: number;
  app_metadata?: {
    role?: string;
    roles?: string[];
    [key: string]: unknown;
  };
  user_metadata?: {
    first_name?: string;
    last_name?: string;
    full_name?: string;
    [key: string]: unknown;
  };
}

export interface VerifyTokenResult {
  userId: string;
  email: string;
  rawPayload: SupabaseJwtPayload;
}

export interface JwkKey {
  kty: string;
  kid?: string;
  use?: string;
  alg?: string;
  n?: string;
  e?: string;
  crv?: string;
  x?: string;
  y?: string;
  [key: string]: unknown;
}

export interface JwksDocument {
  keys: JwkKey[];
}

export interface SupabaseAuthServiceConfig {
  supabaseJwtSecret?: string | null;
  supabasePublicKey?: string | null; // Asymmetric PEM string
  jwks?: JwksDocument | null; // Direct JWKS document injection
  supabaseUrl?: string | null;
  supabaseServiceRoleKey?: string | null;
  expectedIssuer?: string | null;
  expectedAudience?: string | null;
  jwksUrl?: string | null; // Configurable remote or mock JWKS endpoint URL
}

/**
 * Service providing production-grade Supabase Auth access-token verification,
 * supporting HS256, RS256, and ES256 (with IEEE P1363 raw signature encoding),
 * multi-key JWKS lookup by `kid`, dynamic key rotation and caching,
 * mandatory issuer & audience validation, and fail-closed security.
 */
export class SupabaseAuthService {
  private readonly supabaseJwtSecret: string | null;
  private readonly supabasePublicKey: string | null;
  private jwks: JwksDocument | null;
  private readonly supabaseUrl: string | null;
  private readonly supabaseServiceRoleKey: string | null;
  private readonly expectedIssuer: string | null;
  private readonly expectedAudience: string | null;
  private readonly jwksUrl: string | null;
  private lastJwksFetchTimestamp = 0;
  private readonly jwksCacheTtlMs = 5 * 60 * 1000; // 5 minutes cache TTL

  constructor(config?: SupabaseAuthServiceConfig) {
    this.supabaseJwtSecret = config?.supabaseJwtSecret ?? (process.env.SUPABASE_JWT_SECRET?.trim() || null);
    this.supabasePublicKey = config?.supabasePublicKey ?? (process.env.SUPABASE_PUBLIC_KEY?.trim() || null);
    this.jwks = config?.jwks ?? (process.env.SUPABASE_JWKS ? JSON.parse(process.env.SUPABASE_JWKS) : null);
    this.supabaseUrl = config?.supabaseUrl ?? (process.env.SUPABASE_URL?.trim() || null);
    this.supabaseServiceRoleKey = config?.supabaseServiceRoleKey ?? (process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || null);
    this.jwksUrl = config?.jwksUrl ?? (process.env.SUPABASE_JWKS_URL?.trim() || null);

    // Mandatory issuer configuration resolution
    if (config?.expectedIssuer !== undefined) {
      this.expectedIssuer = config.expectedIssuer;
    } else if (this.supabaseUrl) {
      const normalizedUrl = this.supabaseUrl.replace(/\/+$/, '');
      this.expectedIssuer = `${normalizedUrl}/auth/v1`;
    } else {
      this.expectedIssuer = process.env.SUPABASE_EXPECTED_ISSUER?.trim() || null;
    }

    // Mandatory audience configuration resolution
    if (config?.expectedAudience !== undefined) {
      this.expectedAudience = config.expectedAudience;
    } else {
      this.expectedAudience = process.env.SUPABASE_EXPECTED_AUDIENCE?.trim() || 'authenticated';
    }
  }

  /**
   * Securely verifies a Supabase access token (JWT).
   * Validates structure, algorithm declaration, cryptographic signature, issuer, audience, and expiration.
   * FAILS CLOSED: Never skips verification if keys or configurations are missing.
   */
  public verifyAccessToken(token: string): VerifyTokenResult {
    if (!token || typeof token !== 'string') {
      throw new AppError(401, 'Authentication token missing or invalid');
    }

    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new AppError(401, 'Malformed authentication token format');
    }

    const headerB64 = parts[0];
    const payloadB64 = parts[1];
    const signatureB64 = parts[2];

    if (!headerB64 || !payloadB64 || !signatureB64) {
      throw new AppError(401, 'Malformed authentication token parts');
    }

    // 1. Mandatory configuration checks: Fail-closed if issuer or audience configuration is missing
    if (!this.expectedIssuer) {
      throw new AppError(500, 'Supabase expected issuer is not configured on the server. Verification failed closed.');
    }
    if (!this.expectedAudience) {
      throw new AppError(500, 'Supabase expected audience is not configured on the server. Verification failed closed.');
    }

    // 2. Decode header and payload safely
    let header: { alg?: string; typ?: string; kid?: string };
    let payload: SupabaseJwtPayload;

    try {
      header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf-8'));
      payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
    } catch {
      throw new AppError(401, 'Failed to parse token payload');
    }

    const alg = header.alg;
    if (!alg) {
      throw new AppError(401, 'Token header missing algorithm declaration');
    }

    // 3. Cryptographic signature check (Fail-closed)
    const signingInput = `${headerB64}.${payloadB64}`;

    if (alg === 'HS256') {
      if (!this.supabaseJwtSecret) {
        throw new AppError(500, 'Supabase JWT secret is not configured on the server. Verification failed closed.');
      }

      const expectedSig = createHmac('sha256', this.supabaseJwtSecret)
        .update(signingInput)
        .digest('base64url');

      const expectedBuf = Buffer.from(expectedSig);
      const actualBuf = Buffer.from(signatureB64);

      if (expectedBuf.length !== actualBuf.length || !timingSafeEqual(expectedBuf, actualBuf)) {
        throw new AppError(401, 'Invalid authentication token signature');
      }
    } else if (alg === 'RS256' || alg === 'ES256') {
      const publicKey = this.resolvePublicKey(alg, header.kid);

      if (alg === 'RS256') {
        const verifier = createVerify('RSA-SHA256');
        verifier.update(signingInput);
        const signatureBuf = Buffer.from(signatureB64, 'base64url');
        const isValid = verifier.verify(publicKey, signatureBuf);

        if (!isValid) {
          throw new AppError(401, 'Invalid asymmetric token signature');
        }
      } else if (alg === 'ES256') {
        // ES256 in JWT specification is encoded as IEEE P1363 (raw R || S, 64 bytes)
        const signatureBuf = Buffer.from(signatureB64, 'base64url');
        if (signatureBuf.length !== 64) {
          throw new AppError(401, 'Invalid ES256 signature length (must be 64 bytes)');
        }

        const isValid = cryptoVerify(
          'SHA256',
          Buffer.from(signingInput),
          {
            key: publicKey,
            dsaEncoding: 'ieee-p1363',
          },
          signatureBuf,
        );

        if (!isValid) {
          throw new AppError(401, 'Invalid asymmetric ES256 token signature');
        }
      }
    } else {
      throw new AppError(401, `Unsupported token signing algorithm: ${alg}`);
    }

    // 4. Expiration validation
    if (!payload.exp || typeof payload.exp !== 'number') {
      throw new AppError(401, 'Token is missing exp (expiration) claim');
    }
    const nowEpochSeconds = Math.floor(Date.now() / 1000);
    if (payload.exp < nowEpochSeconds) {
      throw new AppError(401, 'Authentication token has expired');
    }

    // 5. Token Subject validation
    if (!payload.sub || typeof payload.sub !== 'string') {
      throw new AppError(401, 'Token subject (user ID) missing or invalid');
    }

    // 6. Mandatory Issuer validation
    if (!payload.iss || payload.iss !== this.expectedIssuer) {
      throw new AppError(401, `Invalid token issuer: expected ${this.expectedIssuer}, got ${payload.iss || 'none'}`);
    }

    // 7. Mandatory Audience validation
    let audMatches = false;
    if (typeof payload.aud === 'string') {
      audMatches = payload.aud === this.expectedAudience;
    } else if (Array.isArray(payload.aud)) {
      audMatches = payload.aud.includes(this.expectedAudience);
    }
    if (!audMatches) {
      throw new AppError(401, `Invalid token audience: expected ${this.expectedAudience}`);
    }

    return {
      userId: payload.sub,
      email: payload.email || '',
      rawPayload: payload,
    };
  }

  /**
   * Updates or rotates active JWKS keys dynamically.
   */
  public updateJwks(newJwks: JwksDocument): void {
    if (!newJwks || !Array.isArray(newJwks.keys)) {
      throw new AppError(400, 'Invalid JWKS document structure');
    }
    this.jwks = newJwks;
    this.lastJwksFetchTimestamp = Date.now();
  }

  /**
   * Resolves KeyObject for asymmetric verification via direct PEM or JWKS lookup by kid.
   */
  private resolvePublicKey(alg: string, kid?: string): KeyObject {
    // 1. If JWKS is provided, lookup key by kid
    if (this.jwks && Array.isArray(this.jwks.keys)) {
      if (!kid) {
        throw new AppError(401, `Token signed with ${alg} missing kid header for JWKS lookup`);
      }
      const matchedJwk = this.jwks.keys.find((k) => k.kid === kid);
      if (!matchedJwk) {
        throw new AppError(401, `Unknown key identifier (kid: ${kid}) in token header`);
      }
      try {
        return createPublicKey({ key: matchedJwk as any, format: 'jwk' });
      } catch (err: any) {
        throw new AppError(500, `Failed to parse JWK for kid ${kid}: ${err.message}`);
      }
    }

    // 2. Direct public key PEM
    if (this.supabasePublicKey) {
      try {
        return createPublicKey(this.supabasePublicKey);
      } catch (err: any) {
        throw new AppError(500, `Invalid server public key configuration for ${alg}: ${err.message}`);
      }
    }

    throw new AppError(500, `Supabase asymmetric key/JWKS for ${alg} is not configured on the server. Verification failed closed.`);
  }

  /**
   * Constructs verified internal AuthenticatedUser principal from verified token and internal user database record.
   * Role is strictly resolved from internal user record (never trusted from frontend or unverified user metadata).
   */
  public constructPrincipal(
    tokenResult: VerifyTokenResult,
    internalUser: {
      id: string;
      email: string;
      role: Role;
      accountStatus: string;
      assignments?: UserAssignmentsInput;
    } | null,
  ): AuthenticatedUser {
    if (!internalUser) {
      throw new AppError(401, 'User account is not registered in Collaborators');
    }

    // Check account status
    const isActive = internalUser.accountStatus === 'ACTIVE';
    if (!isActive) {
      throw new AppError(403, `Account status is ${internalUser.accountStatus}. Access denied.`);
    }

    // Enforce locked internal roles: ADMIN, MENTOR, DEVELOPER
    if (
      internalUser.role !== Roles.ADMIN &&
      internalUser.role !== Roles.MENTOR &&
      internalUser.role !== Roles.DEVELOPER
    ) {
      throw new AppError(403, `External candidate or unsupported role '${internalUser.role}' cannot access internal platform.`);
    }

    return createAuthenticatedUser({
      id: internalUser.id,
      email: internalUser.email,
      role: internalUser.role,
      assignments: internalUser.assignments,
      isActive: true,
    });
  }

  /**
   * Helper to check whether live external Supabase credentials are fully configured in the environment.
   */
  public isExternalConfigured(): boolean {
    return Boolean(
      this.supabaseUrl &&
        (this.supabaseJwtSecret || this.supabasePublicKey || this.jwks) &&
        this.expectedIssuer &&
        this.expectedAudience,
    );
  }
}

export const defaultSupabaseAuthService = new SupabaseAuthService();
