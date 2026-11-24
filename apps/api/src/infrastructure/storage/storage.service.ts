import type { IStorageService } from './storage.interface.js';
import { LocalStorageAdapter } from './local-storage.adapter.js';
import type { StorageBucket, StorageObjectMetadata, StoredFile } from './storage.types.js';
import { validateUploadMetadata } from './storage.validation.js';

export class StorageService implements IStorageService {
  constructor(private adapter: IStorageService = new LocalStorageAdapter()) {}

  async upload(
    bucket: StorageBucket,
    key: string,
    buffer: Buffer,
    metadata: Omit<StorageObjectMetadata, 'bucket' | 'key' | 'uploadedAt'>,
  ): Promise<StorageObjectMetadata> {
    const validation = validateUploadMetadata(bucket, buffer.length, metadata.mimeType);
    if (!validation.valid) {
      throw new Error(`Upload validation failed: ${validation.error}`);
    }
    return this.adapter.upload(bucket, key, buffer, metadata);
  }

  async download(bucket: StorageBucket, key: string): Promise<StoredFile | null> {
    return this.adapter.download(bucket, key);
  }

  async exists(bucket: StorageBucket, key: string): Promise<boolean> {
    return this.adapter.exists(bucket, key);
  }

  async getMetadata(bucket: StorageBucket, key: string): Promise<StorageObjectMetadata | null> {
    return this.adapter.getMetadata(bucket, key);
  }

  async delete(bucket: StorageBucket, key: string): Promise<void> {
    return this.adapter.delete(bucket, key);
  }

  generateObjectKey(bucket: StorageBucket, prefix: string, extension: string): string {
    return this.adapter.generateObjectKey(bucket, prefix, extension);
  }
}

export const defaultStorageService = new StorageService();
