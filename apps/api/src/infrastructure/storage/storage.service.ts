import type { IStorageService } from './storage.interface.js';
import { LocalStorageAdapter } from './local-storage.adapter.js';
import { SupabaseStorageAdapter } from './supabase-storage.adapter.js';
import type {
  StorageActor,
  StorageBucket,
  StorageObjectMetadata,
  StoredFile,
} from './storage.types.js';
import { validateUploadMetadata } from './storage.validation.js';
import { AppError } from '../../utils/app-error.js';
import { Permissions } from '../../common/auth/permissions.js';
import { roleHasPermission } from '../../common/auth/role-permissions.js';

/** Checks whether an actor can perform an action on a stored object. */
export function assertStorageAccess(
  metadata: StorageObjectMetadata,
  actor: StorageActor,
  action: 'read' | 'delete',
): void {
  if (!actor || !actor.id) {
    throw new AppError(401, 'Authentication required to access stored objects');
  }
  if (!actor.isActive) {
    throw new AppError(403, 'Account is inactive or suspended');
  }

  const isPersonal =
    metadata.bucket === 'personal-private' || metadata.visibility === 'personal';

  if (isPersonal) {
    if (!metadata.ownerId || metadata.ownerId !== actor.id) {
      throw new AppError(
        403,
        'Access forbidden: personal data can only be accessed by its uploader',
      );
    }
    return;
  }

  if (action === 'delete') {
    const isOwner = Boolean(metadata.ownerId && metadata.ownerId === actor.id);
    const canDeleteAny = roleHasPermission(actor.role, Permissions.DOCUMENTS_DELETE_ANY);
    if (!isOwner && !canDeleteAny) {
      throw new AppError(403, 'Access forbidden: insufficient permission to delete this file');
    }
    return;
  }

  // action === 'read' for non-personal / restricted buckets
  if (metadata.bucket === 'project-documents') {
    if (!roleHasPermission(actor.role, Permissions.DOCUMENTS_PROJECT_VIEW)) {
      throw new AppError(
        403,
        'Access forbidden: missing DOCUMENTS_PROJECT_VIEW permission',
      );
    }
    return;
  }

  if (metadata.bucket === 'candidate-private') {
    if (!roleHasPermission(actor.role, Permissions.DOCUMENTS_CANDIDATE_RESUME_VIEW)) {
      throw new AppError(
        403,
        'Access forbidden: missing DOCUMENTS_CANDIDATE_RESUME_VIEW permission',
      );
    }
    return;
  }

  // Deny by default for unknown buckets
  throw new AppError(403, 'Access forbidden: unauthorized storage bucket');
}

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

    if (
      (bucket === 'personal-private' || metadata.visibility === 'personal') &&
      !metadata.ownerId
    ) {
      throw new AppError(400, 'Personal uploads must specify an ownerId');
    }

    return this.adapter.upload(bucket, key, buffer, metadata);
  }

  /** Uploads a personal file scoped to the given actor. */
  async uploadPersonal(
    actor: StorageActor,
    key: string,
    buffer: Buffer,
    metadata: Omit<StorageObjectMetadata, 'bucket' | 'key' | 'uploadedAt' | 'ownerId' | 'visibility'>,
  ): Promise<StorageObjectMetadata> {
    if (!actor || !actor.isActive) {
      throw new AppError(403, 'Only active authenticated users can upload personal files');
    }
    if (!roleHasPermission(actor.role, Permissions.DOCUMENTS_PERSONAL_UPLOAD)) {
      throw new AppError(403, 'Missing DOCUMENTS_PERSONAL_UPLOAD permission');
    }

    return this.upload('personal-private', key, buffer, {
      ...metadata,
      ownerId: actor.id,
      visibility: 'personal',
    });
  }

  async download(bucket: StorageBucket, key: string): Promise<StoredFile | null> {
    return this.adapter.download(bucket, key);
  }

  /** Downloads a file after checking actor access. */
  async downloadForUser(
    bucket: StorageBucket,
    key: string,
    actor: StorageActor,
  ): Promise<StoredFile | null> {
    const metadata = await this.adapter.getMetadata(bucket, key);
    if (!metadata) return null;

    assertStorageAccess(metadata, actor, 'read');
    return this.adapter.download(bucket, key);
  }

  async exists(bucket: StorageBucket, key: string): Promise<boolean> {
    return this.adapter.exists(bucket, key);
  }

  async getMetadata(bucket: StorageBucket, key: string): Promise<StorageObjectMetadata | null> {
    return this.adapter.getMetadata(bucket, key);
  }

  async getMetadataForUser(
    bucket: StorageBucket,
    key: string,
    actor: StorageActor,
  ): Promise<StorageObjectMetadata | null> {
    const metadata = await this.adapter.getMetadata(bucket, key);
    if (!metadata) return null;

    assertStorageAccess(metadata, actor, 'read');
    return metadata;
  }

  async delete(bucket: StorageBucket, key: string): Promise<void> {
    return this.adapter.delete(bucket, key);
  }

  async deleteForUser(
    bucket: StorageBucket,
    key: string,
    actor: StorageActor,
  ): Promise<void> {
    const metadata = await this.adapter.getMetadata(bucket, key);
    if (!metadata) return;

    assertStorageAccess(metadata, actor, 'delete');
    await this.adapter.delete(bucket, key);
  }

  generateObjectKey(bucket: StorageBucket, prefix: string, extension: string): string {
    return this.adapter.generateObjectKey(bucket, prefix, extension);
  }
}

function createDefaultStorageAdapter(): IStorageService {
  const hasSupabase =
    Boolean(process.env.SUPABASE_URL?.trim()) &&
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
  const useLocalExplicitly = process.env.STORAGE_DRIVER === 'local';

  if (hasSupabase && !useLocalExplicitly) {
    return new SupabaseStorageAdapter();
  }
  return new LocalStorageAdapter();
}

export const defaultStorageService = new StorageService(createDefaultStorageAdapter());
