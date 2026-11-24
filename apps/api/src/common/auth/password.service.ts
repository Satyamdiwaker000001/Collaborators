import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * Enterprise Password Hashing and Verification Service.
 * Implements salted scrypt key derivation with constant-time equality check
 * to protect against timing attacks.
 */
export class PasswordService {
  private static readonly KEY_LEN = 64;
  private static readonly COST = 16384; // N
  private static readonly BLOCK_SIZE = 8; // r
  private static readonly PARALLELIZATION = 1; // p

  /**
   * Hashes a plaintext password with a unique cryptographic salt.
   * Format: scrypt:salt:derivedKey (all hex encoded)
   */
  public static hashPassword(password: string): string {
    const salt = randomBytes(16).toString('hex');
    const derivedKey = scryptSync(password, salt, this.KEY_LEN, {
      N: this.COST,
      r: this.BLOCK_SIZE,
      p: this.PARALLELIZATION,
    }).toString('hex');

    return `scrypt:${salt}:${derivedKey}`;
  }

  /**
   * Verifies a plaintext password against a stored scrypt hash in constant time.
   */
  public static verifyPassword(password: string, storedHash: string): boolean {
    if (!password || !storedHash) {
      return false;
    }

    const parts = storedHash.split(':');
    if (parts.length !== 3 || parts[0] !== 'scrypt') {
      return false;
    }

    const salt = parts[1];
    const keyHex = parts[2];
    if (!salt || !keyHex) {
      return false;
    }

    const keyBuffer = Buffer.from(keyHex, 'hex');
    const derivedBuffer = scryptSync(password, salt, this.KEY_LEN, {
      N: this.COST,
      r: this.BLOCK_SIZE,
      p: this.PARALLELIZATION,
    });

    if (keyBuffer.length !== derivedBuffer.length) {
      return false;
    }

    return timingSafeEqual(keyBuffer, derivedBuffer);
  }
}
