import { deflateRawSync, crc32 } from 'node:zlib';

export interface XlsxColumn {
  header: string;
  key: string;
  width?: number;
}

export interface XlsxRowData {
  [key: string]: string | number | boolean | Date | null | undefined;
}

/**
 * Native Office Open XML (.xlsx) Workbook Generator.
 * Built directly on Node.js standard libraries (node:zlib and Buffer).
 * Produces genuine PKZip / Office Open XML spreadsheet files (.xlsx) conforming to ECMA-376.
 */
export class NativeXlsxBuilder {
  static buildWorkbook<T extends XlsxRowData>(sheetName: string, columns: XlsxColumn[], rows: T[]): Buffer {
    const safeSheetName = sheetName.replace(/[:\\/?*\[\]]/g, '').slice(0, 31) || 'Sheet1';

    // 1. Build Sheet XML
    const sheetXml = this.generateSheetXml(columns, rows);

    // 2. Build Workbook XML
    const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <bookViews><workbookView xWindow="0" yWindow="0" windowWidth="20480" windowHeight="10240"/></bookViews>
  <sheets>
    <sheet name="${this.escapeXml(safeSheetName)}" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

    // 3. Relationships XMLs
    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

    const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    // 4. Styles XML (Fonts, Fills, Cell Formats)
    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF4F46E5"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="1">
    <border><left/><right/><top/><bottom/><diagonal/></border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="3">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1">
      <alignment vertical="center"/>
    </xf>
  </cellXfs>
</styleSheet>`;

    // 5. Content Types XML
    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

    // Assemble ZIP package
    const files = [
      { name: '[Content_Types].xml', data: Buffer.from(contentTypesXml, 'utf-8') },
      { name: '_rels/.rels', data: Buffer.from(rootRelsXml, 'utf-8') },
      { name: 'xl/_rels/workbook.xml.rels', data: Buffer.from(workbookRelsXml, 'utf-8') },
      { name: 'xl/workbook.xml', data: Buffer.from(workbookXml, 'utf-8') },
      { name: 'xl/styles.xml', data: Buffer.from(stylesXml, 'utf-8') },
      { name: 'xl/worksheets/sheet1.xml', data: Buffer.from(sheetXml, 'utf-8') },
    ];

    return this.createZipArchive(files);
  }

  private static generateSheetXml(columns: XlsxColumn[], rows: XlsxRowData[]): string {
    const colCount = columns.length;
    const lastColLetter = this.getColumnLetter(colCount);
    const rowCount = rows.length + 1; // +1 for header
    const dimensionRef = `A1:${lastColLetter}${Math.max(1, rowCount)}`;

    let xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <dimension ref="${dimensionRef}"/>
  <sheetViews>
    <sheetView tabSelected="1" workbookViewId="0">
      <pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="15"/>
  <cols>`;

    columns.forEach((col, idx) => {
      const width = col.width || Math.max(12, col.header.length + 4);
      xml += `\n    <col min="${idx + 1}" max="${idx + 1}" width="${width}" customWidth="1"/>`;
    });

    xml += `\n  </cols>\n  <sheetData>`;

    // Row 1: Header
    xml += `\n    <row r="1" ht="24" customHeight="1">`;
    columns.forEach((col, idx) => {
      const cellRef = `${this.getColumnLetter(idx + 1)}1`;
      xml += `\n      <c r="${cellRef}" s="1" t="inlineStr"><is><t>${this.escapeXml(col.header)}</t></is></c>`;
    });
    xml += `\n    </row>`;

    // Rows 2..N: Data
    rows.forEach((row, rowIdx) => {
      const rNum = rowIdx + 2;
      xml += `\n    <row r="${rNum}" ht="18">`;
      columns.forEach((col, colIdx) => {
        const cellRef = `${this.getColumnLetter(colIdx + 1)}${rNum}`;
        const val = row[col.key];

        if (val === null || val === undefined || val === '') {
          // empty cell
        } else if (typeof val === 'number') {
          xml += `\n      <c r="${cellRef}" s="2"><v>${val}</v></c>`;
        } else if (typeof val === 'boolean') {
          xml += `\n      <c r="${cellRef}" s="2" t="b"><v>${val ? 1 : 0}</v></c>`;
        } else if (val instanceof Date) {
          xml += `\n      <c r="${cellRef}" s="2" t="inlineStr"><is><t>${this.escapeXml(val.toISOString().slice(0, 19).replace('T', ' '))}</t></is></c>`;
        } else {
          xml += `\n      <c r="${cellRef}" s="2" t="inlineStr"><is><t>${this.escapeXml(String(val))}</t></is></c>`;
        }
      });
      xml += `\n    </row>`;
    });

    xml += `\n  </sheetData>\n  <autoFilter ref="A1:${lastColLetter}1"/>\n</worksheet>`;
    return xml;
  }

  private static getColumnLetter(colIndex: number): string {
    let temp = colIndex;
    let letter = '';
    while (temp > 0) {
      const mod = (temp - 1) % 26;
      letter = String.fromCharCode(65 + mod) + letter;
      temp = Math.floor((temp - mod) / 26);
    }
    return letter;
  }

  private static escapeXml(unsafe: string): string {
    return unsafe
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  /**
   * Minimal standard PKZip ZIP archive serializer conforming to APPNOTE.TXT.
   */
  private static createZipArchive(files: { name: string; data: Buffer }[]): Buffer {
    const fileEntries: {
      name: string;
      compressed: Buffer;
      crc: number;
      uncompressedSize: number;
      localHeaderOffset: number;
    }[] = [];

    const localChunks: Buffer[] = [];
    let currentOffset = 0;

    for (const f of files) {
      const nameBuf = Buffer.from(f.name, 'utf-8');
      const uncompressedSize = f.data.length;
      const crc = crc32(f.data);
      const compressed = deflateRawSync(f.data);
      const compressedSize = compressed.length;

      // Local File Header (30 bytes + name length)
      const localHdr = Buffer.alloc(30 + nameBuf.length);
      localHdr.writeUInt32LE(0x04034b50, 0); // signature
      localHdr.writeUInt16LE(20, 4); // version needed to extract (2.0)
      localHdr.writeUInt16LE(0, 6); // general purpose bit flag
      localHdr.writeUInt16LE(8, 8); // compression method (8 = Deflate)
      localHdr.writeUInt16LE(0, 10); // last mod file time
      localHdr.writeUInt16LE(0, 12); // last mod file date
      localHdr.writeUInt32LE(crc, 14); // crc-32
      localHdr.writeUInt32LE(compressedSize, 18); // compressed size
      localHdr.writeUInt32LE(uncompressedSize, 22); // uncompressed size
      localHdr.writeUInt16LE(nameBuf.length, 26); // file name length
      localHdr.writeUInt16LE(0, 28); // extra field length
      nameBuf.copy(localHdr, 30);

      fileEntries.push({
        name: f.name,
        compressed,
        crc,
        uncompressedSize,
        localHeaderOffset: currentOffset,
      });

      localChunks.push(localHdr, compressed);
      currentOffset += localHdr.length + compressed.length;
    }

    // Central Directory
    const centralDirOffset = currentOffset;
    const centralChunks: Buffer[] = [];
    let centralDirSize = 0;

    for (const e of fileEntries) {
      const nameBuf = Buffer.from(e.name, 'utf-8');
      const cdHdr = Buffer.alloc(46 + nameBuf.length);
      cdHdr.writeUInt32LE(0x02014b50, 0); // signature
      cdHdr.writeUInt16LE(20, 4); // version made by
      cdHdr.writeUInt16LE(20, 6); // version needed to extract
      cdHdr.writeUInt16LE(0, 8); // general purpose bit flag
      cdHdr.writeUInt16LE(8, 10); // compression method (Deflate)
      cdHdr.writeUInt16LE(0, 12); // file time
      cdHdr.writeUInt16LE(0, 14); // file date
      cdHdr.writeUInt32LE(e.crc, 16); // crc-32
      cdHdr.writeUInt32LE(e.compressed.length, 20); // compressed size
      cdHdr.writeUInt32LE(e.uncompressedSize, 24); // uncompressed size
      cdHdr.writeUInt16LE(nameBuf.length, 28); // file name length
      cdHdr.writeUInt16LE(0, 30); // extra field length
      cdHdr.writeUInt16LE(0, 32); // comment length
      cdHdr.writeUInt16LE(0, 34); // disk number start
      cdHdr.writeUInt16LE(0, 36); // internal file attributes
      cdHdr.writeUInt32LE(0, 38); // external file attributes
      cdHdr.writeUInt32LE(e.localHeaderOffset, 42); // relative offset of local header
      nameBuf.copy(cdHdr, 46);

      centralChunks.push(cdHdr);
      centralDirSize += cdHdr.length;
    }

    // End of Central Directory Record (22 bytes)
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0); // signature
    eocd.writeUInt16LE(0, 4); // number of this disk
    eocd.writeUInt16LE(0, 6); // disk where central directory starts
    eocd.writeUInt16LE(fileEntries.length, 8); // number of central directory records on this disk
    eocd.writeUInt16LE(fileEntries.length, 10); // total number of central directory records
    eocd.writeUInt32LE(centralDirSize, 12); // size of central directory
    eocd.writeUInt32LE(centralDirOffset, 16); // offset of start of central directory
    eocd.writeUInt16LE(0, 20); // comment length

    return Buffer.concat([...localChunks, ...centralChunks, eocd]);
  }
}

