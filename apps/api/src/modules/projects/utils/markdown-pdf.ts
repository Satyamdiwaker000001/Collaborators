import mammoth from 'mammoth';

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function htmlToMarkdown(html: string): string {
  let md = html
    .replace(/\r\n/g, '\n')
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, (_, t) => `\n# ${stripTags(t).trim()}\n\n`)
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, (_, t) => `\n## ${stripTags(t).trim()}\n\n`)
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, (_, t) => `\n### ${stripTags(t).trim()}\n\n`)
    .replace(/<h[4-6][^>]*>([\s\S]*?)<\/h[4-6]>/gi, (_, t) => `\n#### ${stripTags(t).trim()}\n\n`)
    .replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, (_, t) => `**${stripTags(t).trim()}**`)
    .replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, (_, t) => `**${stripTags(t).trim()}**`)
    .replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, (_, t) => `*${stripTags(t).trim()}*`)
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, t) => `- ${stripTags(t).trim()}\n`)
    .replace(/<tr[^>]*>([\s\S]*?)<\/tr>/gi, (_, row: string) => {
      const cells = Array.from(row.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)).map((m) =>
        stripTags(m[1] || '').replace(/\s+/g, ' ').trim(),
      );
      return cells.length ? `| ${cells.join(' | ')} |\n` : '';
    })
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/?(ul|ol|table|thead|tbody|div|p)[^>]*>/gi, '\n');

  md = stripTags(md);
  return decodeHtmlEntities(md)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function stripTags(input: string): string {
  return input.replace(/<[^>]+>/g, '');
}

function structurePlainTextToMarkdown(rawText: string, title: string, category: string): string {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      out.push('');
      continue;
    }

    if (/^#{1,6}\s+/.test(line)) {
      out.push(line);
      continue;
    }

    // Preserve numbered SRS/PRD section headers like "1. Introduction" or "2.1 Scope"
    if (/^\d+\.\d+\.\s+[A-Z]/.test(line) && line.length <= 90) {
      out.push(`### ${line}`);
      continue;
    }
    if (/^\d+\.\s+[A-Z]/.test(line) && line.length <= 90) {
      out.push(`## ${line}`);
      continue;
    }

    if (/^[•●▪]\s+/.test(line)) {
      out.push(`- ${line.replace(/^[•●▪]\s+/, '')}`);
      continue;
    }

    out.push(line);
  }

  const body = out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const hasTitleHeading = body.startsWith('# ');
  if (hasTitleHeading) {
    return `${body}\n`;
  }
  return `# ${title}\n\n**Category:** ${category}\n\n${body}\n`;
}

/**
 * Converts uploaded SRS/PRD/DOCX/PDF/text documents into structured Markdown (.md)
 * while preserving headings, lists, and table rows.
 */
export async function convertDocumentToMarkdown(input: {
  title: string;
  category: string;
  filename: string;
  content: Buffer;
  contentType: string;
}): Promise<{ filename: string; content: Buffer; contentType: string }> {
  const lowerName = input.filename.toLowerCase();
  const baseName = input.filename.replace(/\.[^.]+$/, '') || 'document';
  const mdFilename = `${baseName}.md`;

  if (lowerName.endsWith('.md')) {
    return {
      filename: mdFilename,
      content: Buffer.from(input.content.toString('utf8').trim() + '\n', 'utf8'),
      contentType: 'text/markdown; charset=utf-8',
    };
  }

  if (
    lowerName.endsWith('.docx') ||
    input.contentType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    try {
      const result = await mammoth.convertToHtml({ buffer: input.content });
      const mdBody = htmlToMarkdown(result.value || '');
      if (mdBody.length > 0) {
        const finalMd = mdBody.startsWith('# ')
          ? `${mdBody}\n`
          : `# ${input.title}\n\n**Category:** ${input.category}\n\n${mdBody}\n`;
        return {
          filename: mdFilename,
          content: Buffer.from(finalMd, 'utf8'),
          contentType: 'text/markdown; charset=utf-8',
        };
      }
    } catch {
      // Fall through to original binary if DOCX cannot be parsed
    }
  }

  if (lowerName.endsWith('.pdf') || input.contentType === 'application/pdf') {
    try {
      const pdfParseMod: any = await import('pdf-parse');
      let extractedText = '';
      if (typeof pdfParseMod.PDFParse === 'function') {
        const parser = new pdfParseMod.PDFParse({ data: input.content });
        const parsed = await parser.getText();
        extractedText = parsed?.text || '';
      } else if (typeof pdfParseMod.default === 'function') {
        const parsed = await pdfParseMod.default(input.content);
        extractedText = parsed?.text || '';
      }
      if (extractedText.trim().length > 0) {
        const structured = structurePlainTextToMarkdown(extractedText, input.title, input.category);
        return {
          filename: mdFilename,
          content: Buffer.from(structured, 'utf8'),
          contentType: 'text/markdown; charset=utf-8',
        };
      }
    } catch {
      // Fall through to original PDF if extraction fails
    }
  }

  if (
    lowerName.endsWith('.txt') ||
    lowerName.endsWith('.csv') ||
    lowerName.endsWith('.json') ||
    input.contentType.startsWith('text/') ||
    input.contentType === 'application/json'
  ) {
    const rawText = input.content.toString('utf8').trim();
    const md =
      lowerName.endsWith('.json') || input.contentType === 'application/json'
        ? `# ${input.title}\n\n**Category:** ${input.category}\n\n\`\`\`json\n${rawText}\n\`\`\`\n`
        : structurePlainTextToMarkdown(rawText, input.title, input.category);
    return {
      filename: mdFilename,
      content: Buffer.from(md, 'utf8'),
      contentType: 'text/markdown; charset=utf-8',
    };
  }

  return {
    filename: input.filename,
    content: input.content,
    contentType: input.contentType,
  };
}

interface PdfLine {
  text: string;
  font: 'F1' | 'F2' | 'F3'; // F1=Helvetica, F2=Helvetica-Bold, F3=Courier
  size: number;
  indent: number;
  spaceBefore: number;
  spaceAfter: number;
  isRule?: boolean;
}

function sanitizePdfText(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function escapePdfString(text: string): string {
  return sanitizePdfText(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = sanitizePdfText(text).trim();
  if (!clean) return [''];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function markdownToPdfLines(markdown: string): PdfLine[] {
  const rawLines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out: PdfLine[] = [];
  let inCodeBlock = false;

  for (const raw of rawLines) {
    const trimmed = raw.trim();

    if (trimmed.startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      out.push({ text: '', font: 'F3', size: 8, indent: 0, spaceBefore: 0, spaceAfter: 4 });
      continue;
    }

    if (inCodeBlock) {
      const wrapped = wrapText(raw.replace(/\t/g, '  '), 88);
      for (const w of wrapped) {
        out.push({ text: w, font: 'F3', size: 9, indent: 14, spaceBefore: 0, spaceAfter: 2 });
      }
      continue;
    }

    if (!trimmed) {
      out.push({ text: '', font: 'F1', size: 10, indent: 0, spaceBefore: 0, spaceAfter: 6 });
      continue;
    }

    if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
      out.push({ text: '', font: 'F1', size: 10, indent: 0, spaceBefore: 6, spaceAfter: 6, isRule: true });
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1]!.length;
      const text = headingMatch[2]!.replace(/\*\*(.*?)\*\*/g, '$1').trim();
      const size = level === 1 ? 18 : level === 2 ? 14 : level === 3 ? 12 : 11;
      const maxChars = level === 1 ? 52 : level === 2 ? 66 : 78;
      const wrapped = wrapText(text, maxChars);
      wrapped.forEach((w, idx) => {
        out.push({
          text: w,
          font: 'F2',
          size,
          indent: 0,
          spaceBefore: idx === 0 ? (level === 1 ? 6 : 10) : 0,
          spaceAfter: idx === wrapped.length - 1 ? 4 : 1,
        });
      });
      if (level === 1) {
        out.push({ text: '', font: 'F1', size: 8, indent: 0, spaceBefore: 0, spaceAfter: 6, isRule: true });
      }
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const body = trimmed.replace(/^[-*]\s+/, '').replace(/\*\*(.*?)\*\*/g, '$1');
      const wrapped = wrapText(`- ${body}`, 84);
      wrapped.forEach((w, idx) => {
        out.push({
          text: idx === 0 ? w : `  ${w}`,
          font: 'F1',
          size: 10.5,
          indent: 14,
          spaceBefore: 0,
          spaceAfter: 2.5,
        });
      });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const body = trimmed.replace(/\*\*(.*?)\*\*/g, '$1');
      const wrapped = wrapText(body, 84);
      wrapped.forEach((w, idx) => {
        out.push({
          text: idx === 0 ? w : `  ${w}`,
          font: 'F1',
          size: 10.5,
          indent: 12,
          spaceBefore: 0,
          spaceAfter: 2.5,
        });
      });
      continue;
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const wrapped = wrapText(trimmed.replace(/\*\*(.*?)\*\*/g, '$1'), 92);
      for (const w of wrapped) {
        out.push({ text: w, font: 'F3', size: 8.5, indent: 4, spaceBefore: 0, spaceAfter: 2 });
      }
      continue;
    }

    const plain = trimmed
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1');
    const wrapped = wrapText(plain, 88);
    wrapped.forEach((w, idx) => {
      out.push({
        text: w,
        font: 'F1',
        size: 10.5,
        indent: 0,
        spaceBefore: 0,
        spaceAfter: idx === wrapped.length - 1 ? 4 : 2,
      });
    });
  }

  return out;
}

/**
 * Renders structured Markdown into a valid multi-page A4 PDF Buffer with zero external dependencies.
 */
export function renderMarkdownToPdf(markdown: string, fallbackTitle?: string): Buffer {
  const source = markdown.trim() || `# ${fallbackTitle || 'Document'}\n`;
  const lines = markdownToPdfLines(source);

  const pageWidth = 595;
  const pageHeight = 842;
  const marginX = 50;
  const topY = 790;
  const bottomY = 58;

  const pages: string[][] = [];
  let currentOps: string[] = [];
  let y = topY;

  const flushPage = () => {
    if (currentOps.length > 0) {
      pages.push(currentOps);
      currentOps = [];
    }
    y = topY;
  };

  for (const line of lines) {
    const lineHeight = line.isRule ? 6 : line.size * 1.25;
    if (y - line.spaceBefore - lineHeight < bottomY) {
      flushPage();
    }
    y -= line.spaceBefore;

    if (line.isRule) {
      currentOps.push(
        `0.75 w 0.80 0.84 0.82 RG ${marginX} ${y.toFixed(1)} m ${pageWidth - marginX} ${y.toFixed(1)} l S`,
      );
      y -= lineHeight + line.spaceAfter;
      continue;
    }

    if (line.text) {
      const x = marginX + line.indent;
      currentOps.push(
        `BT /${line.font} ${line.size} Tf 0.10 0.13 0.12 rg 1 0 0 1 ${x} ${y.toFixed(1)} Tm (${escapePdfString(line.text)}) Tj ET`,
      );
    }
    y -= lineHeight + line.spaceAfter;
  }

  if (currentOps.length > 0 || pages.length === 0) {
    pages.push(currentOps);
  }

  // Add subtle page numbers in footer
  const totalPages = pages.length;
  pages.forEach((ops, idx) => {
    const footer = `Page ${idx + 1} of ${totalPages}`;
    ops.push(
      `BT /F1 8.5 Tf 0.45 0.50 0.48 rg 1 0 0 1 ${pageWidth - marginX - 58} 32 Tm (${escapePdfString(footer)}) Tj ET`,
    );
  });

  // Build PDF objects: 1=Catalog, 2=Pages, 3=F1, 4=F2, 5=F3, then pairs of (Page, ContentStream)
  const objects: string[] = [];
  const pageObjectIds: number[] = [];

  objects.push(''); // placeholder Catalog (obj 1)
  objects.push(''); // placeholder Pages (obj 2)
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'); // obj 3
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'); // obj 4
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>'); // obj 5

  for (const ops of pages) {
    const streamData = ops.join('\n');
    const contentObjId = objects.length + 2;
    const pageObjId = objects.length + 1;
    pageObjectIds.push(pageObjId);

    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${contentObjId} 0 R >>`,
    );
    objects.push(
      `<< /Length ${Buffer.byteLength(streamData, 'latin1')} >>\nstream\n${streamData}\nendstream`,
    );
  }

  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[1] = `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjectIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}
