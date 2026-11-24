/**
 * Pure TypeScript / Node CSV and TSV spreadsheet generator
 * Fully compatible with Microsoft Excel, LibreOffice Calc, and Google Sheets.
 */

export interface SpreadsheetColumn {
  header: string;
  key: string;
  width?: number;
}

export class SpreadsheetExporter {
  /**
   * Generates a standard CSV content string with UTF-8 BOM so Excel opens it with perfect character encoding.
   */
  static generateCsv<T extends Record<string, any>>(columns: SpreadsheetColumn[], rows: T[]): string {
    const BOM = '\uFEFF';
    const headerLine = columns.map((col) => this.escapeCsvValue(col.header)).join(',');
    const dataLines = rows.map((row) =>
      columns.map((col) => this.escapeCsvValue(row[col.key] ?? '')).join(','),
    );

    return BOM + [headerLine, ...dataLines].join('\r\n');
  }

  private static escapeCsvValue(val: any): string {
    if (val === null || val === undefined) return '""';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return `"${str}"`;
  }
}

