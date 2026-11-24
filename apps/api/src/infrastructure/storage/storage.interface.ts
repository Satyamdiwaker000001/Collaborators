import type { StorageBucket, StorageObjectMetadata, StoredFile } from './storage.types.js';

export interface IStorageService {
  upload(
    bucket: StorageBucket,
    key: string,
    buffer: Buffer,
    metadata: Omit<StorageObjectMetadata, 'bucket' | 'key' | 'uploadedAt'>,
  ): Promise<StorageObjectMetadata>;

  download(bucket: StorageBucket, key: string): Promise<StoredFile | null>;
  exists(bucket: StorageBucket, key: string): Promise<boolean>;
  getMetadata(bucket: StorageBucket, key: string): Promise<StorageObjectMetadata | null>;
  delete(bucket: StorageBucket, key: string): Promise<void>;
  generateObjectKey(bucket: StorageBucket, prefix: string, extension: string): string;
}
