import crypto from 'node:crypto';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { IStorageService } from './storage.interface.js';
import type { StorageBucket, StorageObjectMetadata, StoredFile } from './storage.types.js';
import { decryptBlob, encryptBlob, isEncryptedEnvelope } from './storage-crypto.js';

/**
 * Persistent Supabase Storage adapter implementing IStorageService.
 * Stores AES-256-GCM encrypted content and metadata in private buckets
 * using SHA-256 hashed object keys so filenames and contents stay opaque.
 */
export class SupabaseStorageAdapter implements IStorageService {
  private readonly client: SupabaseClient;
  private readonly ensuredBuckets = new Set<string>();

  constructor(
    supabaseUrl: string = process.env.SUPABASE_URL?.trim() || '',
    serviceRoleKey: string = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '',
  ) {
    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for SupabaseStorageAdapter');
    }

    this.client = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  private getObjectPaths(bucket: StorageBucket, key: string): {
    contentPath: string;
    metaPath: string;
  } {
    const safeKey = path.normalize(key).replace(/^(\.\.[\/\\])+/, '');
    const hash = crypto.createHash('sha256').update(`${bucket}:${safeKey}`).digest('hex');
    const prefix = `${hash.slice(0, 2)}/${hash.slice(2, 4)}`;
    const fileId = hash.slice(4);
    return {
      contentPath: `${prefix}/${fileId}.bin`,
      metaPath: `${prefix}/${fileId}.meta`,
    };
  }

  private async ensurePrivateBucket(bucket: StorageBucket): Promise<void> {
    if (this.ensuredBuckets.has(bucket)) return;

    const { data: existing } = await this.client.storage.getBucket(bucket);
    if (!existing) {
      const { error } = await this.client.storage.createBucket(bucket, {
        public: false,
      });
      if (error && !/already exists/i.test(error.message)) {
        throw new Error(`Failed to create private storage bucket "${bucket}": ${error.message}`);
      }
    }

    this.ensuredBuckets.add(bucket);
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
    await this.ensurePrivateBucket(bucket);
    const { contentPath, metaPath } = this.getObjectPaths(bucket, key);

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

    const contentUpload = await this.client.storage
      .from(bucket)
      .upload(contentPath, encryptedContent, {
        contentType: 'application/octet-stream',
        upsert: true,
      });
    if (contentUpload.error) {
      throw new Error(`Storage content upload failed: ${contentUpload.error.message}`);
    }

    const metaUpload = await this.client.storage
      .from(bucket)
      .upload(metaPath, encryptedMeta, {
        contentType: 'application/octet-stream',
        upsert: true,
      });
    if (metaUpload.error) {
      await this.client.storage.from(bucket).remove([contentPath]);
      throw new Error(`Storage metadata upload failed: ${metaUpload.error.message}`);
    }

    return meta;
  }

  async download(bucket: StorageBucket, key: string): Promise<StoredFile | null> {
    const { contentPath, metaPath } = this.getObjectPaths(bucket, key);

    const metaRes = await this.client.storage.from(bucket).download(metaPath);
    if (metaRes.error || !metaRes.data) return null;

    const contentRes = await this.client.storage.from(bucket).download(contentPath);
    if (contentRes.error || !contentRes.data) return null;

    const rawMeta = Buffer.from(await metaRes.data.arrayBuffer());
    const rawContent = Buffer.from(await contentRes.data.arrayBuffer());

    const metadata = this.parseMetadataBuffer(rawMeta, bucket, key);
    const buffer = this.parseContentBuffer(rawContent, bucket, key, metadata.ownerId);

    return { buffer, metadata };
  }

  async exists(bucket: StorageBucket, key: string): Promise<boolean> {
    const metadata = await this.getMetadata(bucket, key);
    return metadata !== null;
  }

  async getMetadata(bucket: StorageBucket, key: string): Promise<StorageObjectMetadata | null> {
    const { metaPath } = this.getObjectPaths(bucket, key);
    const metaRes = await this.client.storage.from(bucket).download(metaPath);
    if (metaRes.error || !metaRes.data) return null;

    const rawMeta = Buffer.from(await metaRes.data.arrayBuffer());
    return this.parseMetadataBuffer(rawMeta, bucket, key);
  }

  async delete(bucket: StorageBucket, key: string): Promise<void> {
    const { contentPath, metaPath } = this.getObjectPaths(bucket, key);
    await this.client.storage.from(bucket).remove([contentPath, metaPath]);
  }

  generateObjectKey(bucket: StorageBucket, prefix: string, extension: string): string {
    const cleanExt = extension.startsWith('.') ? extension : `.${extension}`;
    const randomId = crypto.randomUUID();
    const safePrefix = prefix.replace(/[^a-zA-Z0-9_/-]/g, '');
    return `${safePrefix}/${bucket}-${randomId}${cleanExt}`.replace(/\/+/g, '/');
  }
}
