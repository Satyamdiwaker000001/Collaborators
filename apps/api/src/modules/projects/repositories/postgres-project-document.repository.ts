import { prisma } from '../../../infrastructure/database/prisma.service.js';
import { defaultStorageService } from '../../../infrastructure/storage/storage.service.js';
import type { StorageActor } from '../../../infrastructure/storage/storage.types.js';
import type { document_category } from '@prisma/client';

export interface UploadProjectDocInput {
  projectId: string;
  category: document_category;
  title: string;
  filename: string;
  content: Buffer;
  contentType: string;
  uploadedBy: string;
}

export class PostgresProjectDocumentRepository {
  private prisma = prisma;

  async uploadAndRecordDocument(input: UploadProjectDocInput) {
    const bucket = 'project-documents';
    
    // Determine version number for this category in the project
    const latestDoc = await this.prisma.project_documents.findFirst({
      where: {
        project_id: input.projectId,
        category: input.category,
      },
      orderBy: {
        version_no: 'desc',
      },
    });

    const nextVersion = latestDoc ? latestDoc.version_no + 1 : 1;
    const safeKey = `${input.projectId}/${input.category.toLowerCase()}/v${nextVersion}-${input.filename}`;

    // Upload to encrypted storage abstraction with owner tracking
    const storageResult = await defaultStorageService.upload(
      bucket,
      safeKey,
      input.content,
      {
        mimeType: input.contentType,
        sizeBytes: input.content.length,
        originalFilename: input.filename,
        ownerId: input.uploadedBy,
        visibility: 'restricted',
      },
    );

    // Save record in PostgreSQL project_documents table
    const docRecord = await this.prisma.project_documents.create({
      data: {
        project_id: input.projectId,
        category: input.category,
        title: input.title,
        storage_bucket: bucket,
        storage_path: storageResult.key,
        version_no: nextVersion,
        uploaded_by: input.uploadedBy,
        supersedes_document_id: latestDoc ? latestDoc.id : null,
      },
    });

    return docRecord;
  }

  async findByProject(projectId: string) {
    return this.prisma.project_documents.findMany({
      where: { project_id: projectId },
      orderBy: [{ category: 'asc' }, { version_no: 'desc' }],
    });
  }

  async getDocumentContent(documentId: string) {
    const doc = await this.prisma.project_documents.findUnique({
      where: { id: documentId },
    });
    if (!doc) return null;

    return defaultStorageService.download('project-documents', doc.storage_path);
  }

  async getDocumentContentForUser(projectId: string, documentId: string, actor: StorageActor) {
    const doc = await this.prisma.project_documents.findFirst({
      where: { id: documentId, project_id: projectId },
    });
    if (!doc) return null;

    const file = await defaultStorageService.downloadForUser(
      'project-documents',
      doc.storage_path,
      actor,
    );
    if (!file) return null;
    return { doc, file };
  }
}

export const postgresProjectDocumentRepository = new PostgresProjectDocumentRepository();
