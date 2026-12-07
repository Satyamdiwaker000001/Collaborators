import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import { AppError } from '../../utils/app-error.js';

const ENCRYPTION_PREFIX = 'enc:v1';
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

/**
 * Central Cryptographic Service providing:
 * - AES-256-GCM authenticated encryption/decryption for tokens & sensitive data at rest/in transit
 * - SHA-256 & HMAC-SHA256 hashing with constant-time comparison
 */
export class CryptoService {
  private readonly encryptionKey: Buffer;
  private readonly hmacSecret: string;

  constructor(secret?: string) {
    const rawSecret =
      secret ||
      process.env.DATA_ENCRYPTION_KEY ||
      process.env.SESSION_SIGNING_SECRET ||
      process.env.SUPABASE_JWT_SECRET ||
      'collaborators-secure-crypto-master-key-32-bytes!';

    this.hmacSecret = rawSecret;
    // Derive a fixed 32-byte AES-256 key deterministically from the configured secret
    this.encryptionKey = scryptSync(rawSecret, 'collaborators-aes256-salt-v1', 32);
  }

  /**
   * Encrypts UTF-8 plaintext using AES-256-GCM with a unique 96-bit IV.
   * Output format: enc:v1:<ivHex>:<authTagHex>:<ciphertextHex>
   */
  public encrypt(plaintext: string): string {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this.encryptionKey, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return `${ENCRYPTION_PREFIX}:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
  }

  /**
   * Decrypts an AES-256-GCM payload and verifies its authentication tag.
   */
  public decrypt(payload: string): string {
    if (!payload || typeof payload !== 'string') {
      throw new AppError(401, 'Encrypted payload is missing');
    }

    const parts = payload.split(':');
    if (parts.length !== 5 || `${parts[0]}:${parts[1]}` !== ENCRYPTION_PREFIX) {
      throw new AppError(401, 'Invalid encrypted payload format');
    }

    const [, , ivHex, tagHex, cipherHex] = parts;
    if (!ivHex || !tagHex || !cipherHex) {
      throw new AppError(401, 'Malformed encrypted payload components');
    }

    try {
      const iv = Buffer.from(ivHex, 'hex');
      const authTag = Buffer.from(tagHex, 'hex');
      const ciphertext = Buffer.from(cipherHex, 'hex');

      const decipher = createDecipheriv(ALGORITHM, this.encryptionKey, iv);
      decipher.setAuthTag(authTag);

      const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
      return decrypted.toString('utf8');
    } catch {
      throw new AppError(401, 'Failed to decrypt or authenticate payload');
    }
  }

  public encryptJson(data: unknown): string {
    return this.encrypt(JSON.stringify(data));
  }

  public decryptJson<T = unknown>(payload: string): T {
    const raw = this.decrypt(payload);
    return JSON.parse(raw) as T;
  }

  /**
   * Computes a SHA-256 hex digest.
   */
  public static sha256(value: string): string {
    return createHash('sha256').update(value, 'utf8').digest('hex');
  }

  /**
   * Computes an HMAC-SHA256 hex signature using the configured secret.
   */
  public hmacSha256(value: string): string {
    return createHmac('sha256', this.hmacSecret).update(value, 'utf8').digest('hex');
  }

  /**
   * Timing-safe string comparison to prevent timing side-channel attacks.
   */
  public static constantTimeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return timingSafeEqual(bufA, bufB);
  }
}

export const defaultCryptoService = new CryptoService();
