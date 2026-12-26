import type { StorageBucket } from './storage.types.js';
import { StorageConfig } from './storage.config.js';

export function validateUploadMetadata(
  bucket: StorageBucket,
  sizeBytes: number,
  mimeType: string,
): { valid: boolean; error?: string } {
  if (bucket === 'candidate-private') {
    if (sizeBytes > StorageConfig.maxCandidateFileSizeBytes) {
      return { valid: false, error: 'File exceeds 10MB limit for candidate files' };
    }
    if (!StorageConfig.allowedCandidateMimeTypes.includes(mimeType as any)) {
      return { valid: false, error: `Invalid MIME type: ${mimeType}` };
    }
  } else if (bucket === 'project-documents') {
    if (sizeBytes > StorageConfig.maxProjectDocumentSizeBytes) {
      return { valid: false, error: 'File exceeds 50MB limit for project documents' };
    }
    if (!StorageConfig.allowedDocumentMimeTypes.includes(mimeType as any)) {
      return { valid: false, error: `Invalid MIME type: ${mimeType}` };
    }
  } else if (bucket === 'personal-private') {
    if (sizeBytes > StorageConfig.maxPersonalFileSizeBytes) {
      return { valid: false, error: 'File exceeds 25MB limit for personal files' };
    }
    if (!StorageConfig.allowedPersonalMimeTypes.includes(mimeType as any)) {
      return { valid: false, error: `Invalid MIME type: ${mimeType}` };
    }
  }
  return { valid: true };
}
