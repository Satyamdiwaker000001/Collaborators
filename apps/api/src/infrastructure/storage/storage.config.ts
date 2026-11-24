export const StorageConfig = {
  maxCandidateFileSizeBytes: 10 * 1024 * 1024, // 10MB
  maxProjectDocumentSizeBytes: 50 * 1024 * 1024, // 50MB
  allowedCandidateMimeTypes: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  allowedDocumentMimeTypes: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/png',
    'image/jpeg',
    'text/plain',
    'text/markdown',
  ],
} as const;
