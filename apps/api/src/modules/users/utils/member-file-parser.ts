import { inflateRawSync } from 'node:zlib';
import mammoth from 'mammoth';
import { AppError } from '../../../utils/app-error.js';

export interface ParsedMemberInput {
  email: string;
  firstName: string;
  lastName?: string | null;
  role: 'DEVELOPER' | 'MENTOR';
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeRowsFromLines(lines: string[]): ParsedMemberInput[] {
  const results: ParsedMemberInput[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]?.trim();
    if (!line) continue;

    // Support comma, tab, semicolon, or pipe delimiters
    const parts = line
      .split(/[,;\t|]+/)
      .map((p) => p.trim().replace(/^["']|["']$/g, ''))
      .filter((p) => p.length > 0);

    if (parts.length === 0) continue;
    if (i === 0 && parts[0]?.toLowerCase() === 'email') continue;

    const emailIdx = parts.findIndex((p) => EMAIL_RE.test(p));
    if (emailIdx === -1) continue;

    const email = parts[emailIdx]!.toLowerCase();
    const otherParts = parts.filter((_, idx) => idx !== emailIdx);
    const firstName = otherParts[0] || email.split('@')[0] || 'Member';
    const lastName = otherParts[1] && !/^(DEVELOPER|MENTOR)$/i.test(otherParts[1]) ? otherParts[1] : null;
    const roleCandidate = parts.find((p) => /^(DEVELOPER|MENTOR)$/i.test(p))?.toUpperCase();
    const role: 'DEVELOPER' | 'MENTOR' = roleCandidate === 'MENTOR' ? 'MENTOR' : 'DEVELOPER';

    results.push({ email, firstName, lastName, role });
  }
  return results;
}

/**
 * Minimal zero-dependency ZIP entry reader for .xlsx (OpenXML) files.
 */
function extractZipEntries(buffer: Buffer): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= buffer.length) {
    if (buffer.readUInt32LE(offset) !== 0x04034b50) break;
    const compression = buffer.readUInt16LE(offset + 8);
    const compressedSize = buffer.readUInt32LE(offset + 18);
    const fileNameLen = buffer.readUInt16LE(offset + 26);
    const extraLen = buffer.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + fileNameLen + extraLen;
    const fileName = buffer.subarray(nameStart, nameStart + fileNameLen).toString('utf8');
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > buffer.length) break;

    const rawData = buffer.subarray(dataStart, dataEnd);
    if (compression === 0) {
      entries.set(fileName, rawData);
    } else if (compression === 8) {
      try {
        entries.set(fileName, inflateRawSync(rawData));
      } catch {
        // Ignore corrupt entry
      }
    }
    offset = dataEnd;
  }
  return entries;
}

function parseXlsxBuffer(buffer: Buffer): ParsedMemberInput[] {
  const entries = extractZipEntries(buffer);
  const sharedStringsXml = entries.get('xl/sharedStrings.xml')?.toString('utf8') || '';
  const sheetXml = entries.get('xl/worksheets/sheet1.xml')?.toString('utf8') || '';

  if (!sheetXml) {
    throw new AppError(400, 'Invalid Excel (.xlsx) file: worksheet not found.');
  }

  const sharedStrings: string[] = [];
  const siMatches = sharedStringsXml.matchAll(/<si>([\s\S]*?)<\/si>/g);
  for (const m of siMatches) {
    const inner = m[1] ?? '';
    const textParts = Array.from(inner.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)).map((t) => t[1] ?? '');
    sharedStrings.push(textParts.join('').trim());
  }

  const lines: string[] = [];
  const rowMatches = sheetXml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g);
  for (const rowMatch of rowMatches) {
    const cells: string[] = [];
    const cellMatches = (rowMatch[1] ?? '').matchAll(/<c([^>]*)>([\s\S]*?)<\/c>/g);
    for (const cellMatch of cellMatches) {
      const attrs = cellMatch[1] ?? '';
      const body = cellMatch[2] ?? '';
      const isShared = /t="s"/.test(attrs);
      const valMatch = body.match(/<v>([\s\S]*?)<\/v>/);
      const inlineMatch = body.match(/<t[^>]*>([\s\S]*?)<\/t>/);
      if (inlineMatch?.[1] !== undefined) {
        cells.push(inlineMatch[1].trim());
      } else if (valMatch?.[1] !== undefined) {
        const rawVal = valMatch[1].trim();
        cells.push(isShared ? (sharedStrings[Number(rawVal)] ?? '') : rawVal);
      }
    }
    if (cells.length > 0) {
      lines.push(cells.join(','));
    }
  }

  return normalizeRowsFromLines(lines);
}

export async function parseMembersFromUploadedFile(
  fileName: string,
  fileBase64: string,
): Promise<ParsedMemberInput[]> {
  const cleanBase64 = fileBase64.includes(',') ? fileBase64.split(',')[1]! : fileBase64;
  const buffer = Buffer.from(cleanBase64, 'base64');
  const ext = fileName.toLowerCase().split('.').pop() || '';

  let parsed: ParsedMemberInput[] = [];

  if (ext === 'csv' || ext === 'txt') {
    parsed = normalizeRowsFromLines(buffer.toString('utf8').split(/\r?\n/));
  } else if (ext === 'json') {
    const json = JSON.parse(buffer.toString('utf8'));
    const arr = Array.isArray(json) ? json : Array.isArray(json?.members) ? json.members : [];
    parsed = arr
      .filter((item: any) => item && typeof item.email === 'string' && EMAIL_RE.test(item.email.trim()))
      .map((item: any) => ({
        email: item.email.trim().toLowerCase(),
        firstName: String(item.firstName || item.email.split('@')[0] || 'Member').trim(),
        lastName: item.lastName ? String(item.lastName).trim() : null,
        role: String(item.role || '').toUpperCase() === 'MENTOR' ? 'MENTOR' : 'DEVELOPER',
      }));
  } else if (ext === 'docx') {
    const { value } = await mammoth.extractRawText({ buffer });
    parsed = normalizeRowsFromLines(value.split(/\r?\n/));
  } else if (ext === 'pdf') {
    const pdfParseModule: any = await import('pdf-parse');
    const pdfParse = pdfParseModule.default || pdfParseModule;
    const pdfData = await pdfParse(buffer);
    parsed = normalizeRowsFromLines(String(pdfData?.text || '').split(/\r?\n/));
  } else if (ext === 'xlsx') {
    parsed = parseXlsxBuffer(buffer);
  } else {
    throw new AppError(
      400,
      'Unsupported file format. Please upload CSV, Excel (.xlsx), PDF (.pdf), Word (.docx), TXT, or JSON.',
    );
  }

  if (parsed.length === 0) {
    throw new AppError(
      400,
      'No valid member records found. Ensure your file follows the format: email, firstName, lastName, role (DEVELOPER or MENTOR).',
    );
  }

  return parsed;
}
