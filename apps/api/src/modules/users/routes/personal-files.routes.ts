import crypto from 'node:crypto';
import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../../common/auth/authorize.middleware.js';
import { defaultStorageService } from '../../../infrastructure/storage/storage.service.js';
import type { StorageActor } from '../../../infrastructure/storage/storage.types.js';

interface PersonalFileEntry {
  id: string;
  key: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

const uploadSchema = z.object({
  filename: z.string().min(1).max(200),
  contentType: z.string().min(3).max(120),
  contentBase64: z.string().min(1),
});

function getIndexKey(userId: string): string {
  return `users/${userId}/_index.json`;
}

async function readIndex(actor: StorageActor): Promise<PersonalFileEntry[]> {
  const existing = await defaultStorageService.downloadForUser(
    'personal-private',
    getIndexKey(actor.id),
    actor,
  );
  if (!existing) return [];
  try {
    return JSON.parse(existing.buffer.toString('utf-8')) as PersonalFileEntry[];
  } catch {
    return [];
  }
}

async function writeIndex(actor: StorageActor, entries: PersonalFileEntry[]): Promise<void> {
  const buf = Buffer.from(JSON.stringify(entries), 'utf-8');
  await defaultStorageService.uploadPersonal(actor, getIndexKey(actor.id), buf, {
    mimeType: 'application/json' as any,
    sizeBytes: buf.length,
    originalFilename: '_index.json',
  });
}

export function createPersonalFilesRouter(): Router {
  const router = Router();
  router.use(requireAuth());

  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const entries = await readIndex(req.user!);
      return res.status(200).json({ success: true, data: entries });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = uploadSchema.parse(req.body);
      const buffer = Buffer.from(parsed.contentBase64, 'base64');
      const fileId = crypto.randomUUID();
      const ext = parsed.filename.includes('.') ? parsed.filename.split('.').pop() || 'bin' : 'bin';
      const key = defaultStorageService.generateObjectKey(
        'personal-private',
        `users/${req.user!.id}`,
        ext,
      );

      await defaultStorageService.uploadPersonal(req.user!, key, buffer, {
        mimeType: parsed.contentType,
        sizeBytes: buffer.length,
        originalFilename: parsed.filename,
      });

      const entry: PersonalFileEntry = {
        id: fileId,
        key,
        filename: parsed.filename,
        mimeType: parsed.contentType,
        sizeBytes: buffer.length,
        uploadedAt: new Date().toISOString(),
      };

      const entries = await readIndex(req.user!);
      entries.unshift(entry);
      await writeIndex(req.user!, entries);

      return res.status(201).json({ success: true, data: entry });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:fileId/download', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const entries = await readIndex(req.user!);
      const entry = entries.find((e) => e.id === req.params.fileId);
      if (!entry) {
        return res.status(404).json({ success: false, error: { message: 'File not found' } });
      }

      const file = await defaultStorageService.downloadForUser(
        'personal-private',
        entry.key,
        req.user!,
      );
      if (!file) {
        return res.status(404).json({ success: false, error: { message: 'File not found' } });
      }

      const safeName = entry.filename.replace(/["\r\n]/g, '_');
      res.setHeader('Content-Type', entry.mimeType || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      return res.send(file.buffer);
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:fileId', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const entries = await readIndex(req.user!);
      const entry = entries.find((e) => e.id === req.params.fileId);
      if (!entry) {
        return res.status(404).json({ success: false, error: { message: 'File not found' } });
      }

      await defaultStorageService.deleteForUser('personal-private', entry.key, req.user!);
      await writeIndex(
        req.user!,
        entries.filter((e) => e.id !== entry.id),
      );
      return res.status(200).json({ success: true, data: { success: true } });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

export const defaultPersonalFilesRouter = createPersonalFilesRouter();
