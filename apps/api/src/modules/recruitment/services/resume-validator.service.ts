// @ts-ignore
import { PDFParse } from 'pdf-parse';

export interface ResumeValidationResult {
  isValid: boolean;
  error?: string;
  extractedText?: string;
  detectedSections?: string[];
  contactDetails?: {
    emails: string[];
    phones: string[];
    links: string[];
  };
  metrics?: {
    charCount: number;
    wordCount: number;
    pageCount?: number | undefined;
  };
}

/**
 * Standard section indicators found in legitimate candidate resumes & CVs.
 */
const RESUME_SECTION_KEYWORDS = [
  'experience',
  'employment',
  'work history',
  'education',
  'academic',
  'qualification',
  'skills',
  'technical skills',
  'competencies',
  'technologies',
  'projects',
  'personal projects',
  'key projects',
  'summary',
  'professional summary',
  'profile',
  'objective',
  'certifications',
  'achievements',
  'publications',
  'awards',
  'contact',
];

/**
 * Extracts textual content from a PDF document buffer.
 */
export async function extractDocumentText(
  buffer: Buffer,
  _filename?: string,
  _mimeType?: string
): Promise<{ text: string; numPages?: number | undefined }> {
  if (!buffer || buffer.length === 0) {
    throw new Error('File buffer is empty.');
  }

  try {
    const uint8 = new Uint8Array(buffer);
    const parser = new PDFParse(uint8);
    const res = await parser.getText();
    const text = typeof res === 'string' ? res : (res?.text || '');
    const totalPages = (res as any)?.total ?? (res as any)?.numpages;
    return { text, numPages: typeof totalPages === 'number' ? totalPages : undefined };
  } catch (pdfErr: any) {
    throw new Error(`Failed to read PDF document: ${pdfErr?.message || 'Corrupt or unreadable PDF'}`);
  }
}

/**
 * Validates that an uploaded file:
 * 1. Has strictly `.pdf` extension.
 * 2. Has valid PDF magic binary signature (%PDF).
 * 3. Contains legitimate resume content (Experience, Education, Skills, Projects, etc.).
 */
export async function validateResumeContent(
  buffer: Buffer,
  filename?: string,
  _mimeType?: string
): Promise<ResumeValidationResult> {
  // 1. Strict .pdf extension check
  const lowerName = (filename || '').toLowerCase().trim();
  if (!lowerName.endsWith('.pdf')) {
    return {
      isValid: false,
      error: 'Invalid file format. Only PDF (.pdf) documents are accepted.',
    };
  }

  // 2. Binary signature check: must be a genuine PDF (%PDF-)
  if (!buffer || buffer.length < 500) {
    return {
      isValid: false,
      error: 'The uploaded file is empty or contains insufficient data to be a resume.',
    };
  }

  const magic = buffer.subarray(0, 5).toString('ascii');
  if (!magic.startsWith('%PDF')) {
    return {
      isValid: false,
      error: 'The file is not a valid PDF document. Please upload a genuine PDF resume.',
    };
  }

  // 3. Extract text from inside the PDF
  let extractedText = '';
  let pageCount: number | undefined;

  try {
    const extraction = await extractDocumentText(buffer, filename);
    extractedText = (extraction.text || '').trim();
    pageCount = extraction.numPages;
  } catch (err: any) {
    return {
      isValid: false,
      error: err.message || 'The PDF file could not be read. Please upload a readable text PDF resume.',
    };
  }

  // 4. Text & Word Density Check
  const words = extractedText.split(/\s+/).filter(Boolean);
  if (words.length < 50 || extractedText.length < 250) {
    return {
      isValid: false,
      error: 'The PDF contains insufficient readable text. Scanned images or blank files without readable text cannot be screened by our ATS.',
    };
  }

  // 5. Resume Content Section Check
  const lowerText = extractedText.toLowerCase();
  const detectedSections = RESUME_SECTION_KEYWORDS.filter((sectionKw) =>
    new RegExp(`\\b${sectionKw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lowerText)
  );

  // A genuine resume must contain at least 2 distinct resume sections
  if (detectedSections.length < 2) {
    return {
      isValid: false,
      error: 'The content inside this PDF does not match a resume or CV structure. A valid resume must contain standard sections like Experience, Education, Technical Skills, or Projects.',
    };
  }

  // 6. Contact Information Check
  const emails = extractedText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  const phones = extractedText.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\b\d{10}\b/g) || [];
  const links = extractedText.match(/(linkedin\.com\/[^\s]+|github\.com\/[^\s]+|gitlab\.com\/[^\s]+|portfolio[^\s]*)/gi) || [];

  return {
    isValid: true,
    extractedText,
    detectedSections,
    contactDetails: {
      emails: Array.from(new Set(emails)),
      phones: Array.from(new Set(phones)),
      links: Array.from(new Set(links)),
    },
    metrics: {
      charCount: extractedText.length,
      wordCount: words.length,
      pageCount,
    },
  };
}
