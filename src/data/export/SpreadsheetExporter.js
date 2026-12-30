/**
 * CSV / XLSX rendering of {headers, rows} tables (implements SpreadsheetExporterPort).
 * The XLSX writer (write-excel-file) is loaded on demand so it does not weigh on the initial page load.
 */

// Cells starting with these characters are interpreted as formulas by Excel/Sheets
// (CSV/formula injection). Text cells are prefixed with an apostrophe.
const FORMULA_START = /^[=+\-@\t\r]/
const safeCell = (v) => (typeof v === 'string' && FORMULA_START.test(v) ? `'${v}` : v)

const csvCell = (v) => {
  const s = String(safeCell(v) ?? '')
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export class SpreadsheetExporter {
  toCsv({ headers, rows }) {
    const lines = [headers, ...rows].map((row) => row.map(csvCell).join(','))
    // BOM so Excel opens UTF-8 (accents) correctly.
    return new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' })
  }

  async toXlsx(sheets) {
    const { default: writeExcelFile } = await import('write-excel-file/browser')
    const input = sheets.map((sheet) => ({
      sheet: sheet.name.slice(0, 31),
      stickyRowsCount: 1,
      columns: sheet.headers.map((h, i) => ({
        width: Math.min(Math.max(String(h).length, ...sheet.rows.slice(0, 200).map((r) => String(r[i] ?? '').length)) + 2, 40),
      })),
      data: [
        sheet.headers.map((h) => ({ value: String(h), fontWeight: 'bold' })),
        ...sheet.rows.map((row) => row.map((v) => (v === '' || v === null || v === undefined ? null : { value: safeCell(v) }))),
      ],
    }))
    return writeExcelFile(input).toBlob()
  }
}
