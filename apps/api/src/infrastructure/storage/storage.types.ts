import type { Role } from '../../common/auth/roles.js';

export type StorageBucket =
  | 'candidate-private'
  | 'project-documents'
  | 'personal-private';

export type StorageVisibility = 'personal' | 'restricted';

export interface StorageActor {
  id: string;
  role: Role;
  isActive: boolean;
}

export interface StorageObjectMetadata {
  bucket: StorageBucket;
  key: string;
  sizeBytes: number;
  mimeType: string;
  originalFilename: string;
  uploadedAt: Date;
  ownerId?: string;
  visibility?: StorageVisibility;
}

export interface StoredFile {
  buffer: Buffer;
  metadata: StorageObjectMetadata;
}
