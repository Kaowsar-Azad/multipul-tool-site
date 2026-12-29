export interface ParsedSheetTable {
  name: string;
  rows: string[][];
  rowCount: number;
  colCount: number;
}

export async function parseCsvTextToRows(csvText: string): Promise<string[][]> {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(csvText, { type: "string", raw: false });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) return [];
  const ws = wb.Sheets[firstSheetName];
  if (!ws) return [];
  const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" }) as unknown[][];
  return raw.map((row) =>
    Array.isArray(row)
      ? row.map((v) => (v === null || v === undefined ? "" : String(v)))
      : []
  );
}

export async function parseCsvFileToRows(file: File): Promise<string[][]> {
  const text = await file.text();
  return parseCsvTextToRows(text);
}

export async function rowsToXlsxBlob(
  rows: string[][],
  sheetName = "Sheet1"
): Promise<Blob> {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);

  // Auto-calculate clean column widths so Bengali/English headers aren't clipped in Excel
  const maxCols = rows.reduce((m, r) => Math.max(m, r.length), 0);
  ws["!cols"] = Array.from({ length: maxCols }, (_, cIdx) => {
    let longest = 10;
    for (let r = 0; r < Math.min(rows.length, 200); r++) {
      const len = (rows[r]?.[cIdx] ?? "").length;
      if (len > longest) longest = len;
    }
    return { wch: Math.min(48, longest + 3) };
  });

  const cleanName = (sheetName.trim() || "Sheet1").replace(/[\\/?*[\]:]/g, "").slice(0, 31) || "Sheet1";
  XLSX.utils.book_append_sheet(wb, ws, cleanName);

  const bytes = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  return new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export async function parseExcelFileToSheets(
  file: File
): Promise<ParsedSheetTable[]> {
  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });

  return wb.SheetNames.map((name) => {
    const ws = wb.Sheets[name];
    const raw = ws
      ? (XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" }) as unknown[][])
      : [];
    const rows = raw.map((row) =>
      Array.isArray(row)
        ? row.map((v) => (v === null || v === undefined ? "" : String(v)))
        : []
    );
    const colCount = rows.reduce((m, r) => Math.max(m, r.length), 0);
    return { name, rows, rowCount: rows.length, colCount };
  });
}

export function rowsToCsvBlob(
  rows: string[][],
  options: { delimiter?: "," | ";" | "\t"; includeBom?: boolean } = {}
): Blob {
  const delim = options.delimiter ?? ",";
  const includeBom = options.includeBom ?? true;

  const escapeCell = (val: string) => {
    if (val.includes(delim) || /["\r\n]/.test(val)) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  const csvBody = rows.map((row) => row.map(escapeCell).join(delim)).join("\r\n");
  return new Blob([(includeBom ? "\uFEFF" : "") + csvBody], {
    type: "text/csv;charset=utf-8",
  });
}
