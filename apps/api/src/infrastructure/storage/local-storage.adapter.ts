import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { IStorageService } from './storage.interface.js';
import type { StorageBucket, StorageObjectMetadata, StoredFile } from './storage.types.js';
import { decryptBlob, encryptBlob, isEncryptedEnvelope } from './storage-crypto.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_STORAGE_DIR = path.resolve(__dirname, '../../../data/.blobs');
const LEGACY_STORAGE_DIR = path.resolve(__dirname, '../../../.data/storage');

/** Local filesystem storage adapter implementing IStorageService. */
export class LocalStorageAdapter implements IStorageService {
  private baseDir: string;
  private legacyDir: string;

  constructor(
    baseDir: string = process.env.STORAGE_LOCAL_DIR || DEFAULT_STORAGE_DIR,
    legacyDir: string = LEGACY_STORAGE_DIR,
  ) {
    this.baseDir = baseDir;
    this.legacyDir = legacyDir;
  }

  private getShardedPaths(bucket: StorageBucket, key: string): {
    dir: string;
    filePath: string;
    metaPath: string;
  } {
    const safeKey = path.normalize(key).replace(/^(\.\.[\/\\])+/, '');
    const hash = crypto.createHash('sha256').update(`${bucket}:${safeKey}`).digest('hex');

    const p1 = hash.substring(0, 2);
    const p2 = hash.substring(2, 4);
    const p3 = hash.substring(4, 6);
    const p4 = hash.substring(6, 8);
    const fileId = hash.substring(8);

    const dir = path.join(this.baseDir, p1, p2, p3, p4);
    return {
      dir,
      filePath: path.join(dir, `${fileId}.bin`),
      metaPath: path.join(dir, `${fileId}.meta`),
    };
  }

  private getLegacyPaths(bucket: StorageBucket, key: string): {
    filePath: string;
    metaPath: string;
  } {
    const safeKey = path.normalize(key).replace(/^(\.\.[\/\\])+/, '');
    const fullPath = path.join(this.legacyDir, bucket, safeKey);
    return {
      filePath: fullPath,
      metaPath: `${fullPath}.meta.json`,
    };
  }

  private parseMetadataBuffer(raw: Buffer, bucket: StorageBucket, key: string): StorageObjectMetadata {
    const jsonBuffer = isEncryptedEnvelope(raw)
      ? decryptBlob(raw, { bucket, key })
      : raw;
    const metadata = JSON.parse(jsonBuffer.toString('utf-8')) as StorageObjectMetadata;
    metadata.uploadedAt = new Date(metadata.uploadedAt);
    return metadata;
  }

  private parseContentBuffer(
    raw: Buffer,
    bucket: StorageBucket,
    key: string,
    ownerId?: string,
  ): Buffer {
    return isEncryptedEnvelope(raw)
      ? decryptBlob(raw, { bucket, key, ownerId })
      : raw;
  }

  async upload(
    bucket: StorageBucket,
    key: string,
    buffer: Buffer,
    metadata: Omit<StorageObjectMetadata, 'bucket' | 'key' | 'uploadedAt'>,
  ): Promise<StorageObjectMetadata> {
    const { dir, filePath, metaPath } = this.getShardedPaths(bucket, key);
    await fs.mkdir(dir, { recursive: true, mode: 0o700 });

    const visibility = metadata.visibility ?? (bucket === 'personal-private' ? 'personal' : 'restricted');
    const ownerId = metadata.ownerId;

    const meta: StorageObjectMetadata = {
      bucket,
      key,
      sizeBytes: buffer.length,
      mimeType: metadata.mimeType,
      originalFilename: metadata.originalFilename,
      uploadedAt: new Date(),
      ...(ownerId ? { ownerId } : {}),
      visibility,
    };

    const encryptedContent = encryptBlob(buffer, { bucket, key, ownerId });
    const encryptedMeta = encryptBlob(Buffer.from(JSON.stringify(meta), 'utf-8'), { bucket, key });

    await fs.writeFile(filePath, encryptedContent, { mode: 0o600 });
    await fs.writeFile(metaPath, encryptedMeta, { mode: 0o600 });

    return meta;
  }

  async download(bucket: StorageBucket, key: string): Promise<StoredFile | null> {
    const { filePath, metaPath } = this.getShardedPaths(bucket, key);

    try {
      const rawMeta = await fs.readFile(metaPath);
      const metadata = this.parseMetadataBuffer(rawMeta, bucket, key);
      const rawContent = await fs.readFile(filePath);
      const buffer = this.parseContentBuffer(rawContent, bucket, key, metadata.ownerId);
      return { buffer, metadata };
    } catch (err) {
      const isMissing =
        err instanceof Error && 'code' in err && (err as NodeJS.ErrnoException).code === 'ENOENT';
      if (!isMissing) {
        throw err;
      }

      const legacy = this.getLegacyPaths(bucket, key);
      try {
        const buffer = await fs.readFile(legacy.filePath);
        const rawMeta = await fs.readFile(legacy.metaPath);
        const metadata = this.parseMetadataBuffer(rawMeta, bucket, key);

        this.upload(bucket, key, buffer, metadata).catch((migErr) => {
          console.warn('Legacy file migration failed:', migErr);
        });

        return { buffer, metadata };
      } catch {
        return null;
      }
    }
  }

  async exists(bucket: StorageBucket, key: string): Promise<boolean> {
    const { filePath } = this.getShardedPaths(bucket, key);
    try {
      await fs.access(filePath);
      return true;
    } catch {
      const legacy = this.getLegacyPaths(bucket, key);
      try {
        await fs.access(legacy.filePath);
        return true;
      } catch {
        return false;
      }
    }
  }

  async getMetadata(bucket: StorageBucket, key: string): Promise<StorageObjectMetadata | null> {
    const { metaPath } = this.getShardedPaths(bucket, key);
    try {
      const rawMeta = await fs.readFile(metaPath);
      return this.parseMetadataBuffer(rawMeta, bucket, key);
    } catch (err) {
      const isMissing =
        err instanceof Error && 'code' in err && (err as NodeJS.ErrnoException).code === 'ENOENT';
      if (!isMissing) {
        throw err;
      }

      const legacy = this.getLegacyPaths(bucket, key);
      try {
        const rawMeta = await fs.readFile(legacy.metaPath);
        return this.parseMetadataBuffer(rawMeta, bucket, key);
      } catch {
        return null;
      }
    }
  }

  async delete(bucket: StorageBucket, key: string): Promise<void> {
    const { filePath, metaPath } = this.getShardedPaths(bucket, key);
    try {
      await fs.unlink(filePath);
      await fs.unlink(metaPath);
    } catch {
      // Ignore missing files
    }

    const legacy = this.getLegacyPaths(bucket, key);
    try {
      await fs.unlink(legacy.filePath);
      await fs.unlink(legacy.metaPath);
    } catch {
      // Ignore missing files
    }
  }

  generateObjectKey(_bucket: StorageBucket, prefix: string, extension: string): string {
    const randomHex = crypto.randomBytes(16).toString('hex');
    const cleanExt = extension.replace(/^\./, '');
    const cleanPrefix = prefix.replace(/^\/+|\/+$/g, '');
    return cleanPrefix ? `${cleanPrefix}/${randomHex}.${cleanExt}` : `${randomHex}.${cleanExt}`;
  }
}
