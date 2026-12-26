import crypto from 'node:crypto';
import { env } from '../../config/env.js';

const ENVELOPE_MAGIC = Buffer.from('CBENC1', 'ascii');
const IV_LENGTH = 12;
const TAG_LENGTH = 16;
const HEADER_LENGTH = ENVELOPE_MAGIC.length + IV_LENGTH + TAG_LENGTH;

let warnedDevFallback = false;

function getMasterKeyBytes(): Buffer {
  const configured = env.STORAGE_ENCRYPTION_KEY || process.env.STORAGE_ENCRYPTION_KEY;
  if (configured && configured.length >= 32) {
    return crypto.createHash('sha256').update(configured, 'utf8').digest();
  }

  if (env.NODE_ENV === 'production') {
    throw new Error(
      'STORAGE_ENCRYPTION_KEY (min 32 chars) is required in production for encrypted blob storage.',
    );
  }

  if (!warnedDevFallback) {
    warnedDevFallback = true;
    console.warn(
      '[storage-crypto] STORAGE_ENCRYPTION_KEY is not set; using development fallback key.',
    );
  }
  const devSeed = env.SUPABASE_JWT_SECRET || 'collaborators-local-dev-storage-key-do-not-use-in-prod';
  return crypto.createHash('sha256').update(`dev-storage:${devSeed}`, 'utf8').digest();
}

/** Derives a scoped encryption key for an object. */
function deriveObjectKey(context: { bucket: string; key: string; ownerId?: string | undefined }): Buffer {
  const masterKey = getMasterKeyBytes();
  const info = context.ownerId
    ? `bucket=${context.bucket}|owner=${context.ownerId}|key=${context.key}`
    : `bucket=${context.bucket}|key=${context.key}`;
  return crypto.createHmac('sha256', masterKey).update(info, 'utf8').digest();
}

export function isEncryptedEnvelope(data: Buffer): boolean {
  return (
    data.length >= HEADER_LENGTH &&
    data.subarray(0, ENVELOPE_MAGIC.length).equals(ENVELOPE_MAGIC)
  );
}

/** Encrypts a buffer before storage. */
export function encryptBlob(
  plaintext: Buffer,
  context: { bucket: string; key: string; ownerId?: string | undefined },
): Buffer {
  const objectKey = deriveObjectKey(context);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', objectKey, iv);

  const aad = Buffer.from(`${context.bucket}:${context.key}:${context.ownerId ?? ''}`, 'utf8');
  cipher.setAAD(aad);

  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([ENVELOPE_MAGIC, iv, authTag, encrypted]);
}

/** Decrypts a stored buffer. */
export function decryptBlob(
  envelope: Buffer,
  context: { bucket: string; key: string; ownerId?: string | undefined },
): Buffer {
  if (!isEncryptedEnvelope(envelope)) {
    throw new Error('Invalid encrypted blob envelope');
  }

  const ivStart = ENVELOPE_MAGIC.length;
  const tagStart = ivStart + IV_LENGTH;
  const dataStart = tagStart + TAG_LENGTH;

  const iv = envelope.subarray(ivStart, tagStart);
  const authTag = envelope.subarray(tagStart, dataStart);
  const ciphertext = envelope.subarray(dataStart);

  const objectKey = deriveObjectKey(context);
  const decipher = crypto.createDecipheriv('aes-256-gcm', objectKey, iv);

  const aad = Buffer.from(`${context.bucket}:${context.key}:${context.ownerId ?? ''}`, 'utf8');
  decipher.setAAD(aad);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}
