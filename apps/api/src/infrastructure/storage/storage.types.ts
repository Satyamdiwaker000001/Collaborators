export type StorageBucket = 'candidate-private' | 'project-documents';

export interface StorageObjectMetadata {
  bucket: StorageBucket;
  key: string;
  sizeBytes: number;
  mimeType: string;
  originalFilename: string;
  uploadedAt: Date;
}

export interface StoredFile {
  buffer: Buffer;
  metadata: StorageObjectMetadata;
}
