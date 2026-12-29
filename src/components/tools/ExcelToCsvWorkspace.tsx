"use client";

import { useCallback, useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  FileArchive,
  FileSpreadsheet,
  Upload,
} from "lucide-react";
import {
  parseExcelFileToSheets,
  rowsToCsvBlob,
  type ParsedSheetTable,
} from "@/engines/dataToolsEngine";
import { zipBlobs } from "@/engines/pdfToolsEngine";
import { downloadBlob, formatBytes, stripExtension } from "@/lib/fileDownload";

export function ExcelToCsvWorkspace() {
  const [file, setFile] = useState<File | null>(null);
  const [sheets, setSheets] = useState<ParsedSheetTable[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [delimiter, setDelimiter] = useState<"," | ";" | "\t">(",");
  const [includeBom, setIncludeBom] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = useCallback(async (incoming: File) => {
    if (!/\.(xlsx|xls|ods)$/i.test(incoming.name)) {
      setErrorMsg("Please select an Excel workbook (.xlsx or .xls).");
      return;
    }
    setErrorMsg(null);
    try {
      const parsed = await parseExcelFileToSheets(incoming);
      if (parsed.length === 0) {
        setErrorMsg("No sheets were found inside this workbook.");
        return;
      }
      setFile(incoming);
      setSheets(parsed);
      setActiveIdx(0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not parse Excel file.");
    }
  }, []);

  const activeSheet = sheets[activeIdx] ?? null;

  const handleDownloadActive = useCallback(() => {
    if (!file || !activeSheet) return;
    const blob = rowsToCsvBlob(activeSheet.rows, { delimiter, includeBom });
    const base = stripExtension(file.name);
    const sheetSuffix = sheets.length > 1 ? `-${activeSheet.name.replace(/\s+/g, "_")}` : "";
    downloadBlob(blob, `${base}${sheetSuffix}.csv`);
  }, [file, activeSheet, sheets.length, delimiter, includeBom]);

  const handleDownloadAllZip = useCallback(async () => {
    if (!file || sheets.length === 0) return;
    const base = stripExtension(file.name);
    const zip = await zipBlobs(
      sheets.map((s) => ({
        fileName: `${s.name.replace(/[\\/:*?"<>|]/g, "_")}.csv`,
        blob: rowsToCsvBlob(s.rows, { delimiter, includeBom }),
      }))
    );
    downloadBlob(zip, `${base}-all-sheets-csv.zip`);
  }, [file, sheets, delimiter, includeBom]);

  const previewRows = activeSheet ? activeSheet.rows.slice(0, 50) : [];

  return (
    <section className="space-y-4">
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-destructive-border bg-destructive-soft px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const f = e.dataTransfer.files[0];
          if (f) void handleFile(f);
        }}
        className={`studio-elevated rounded-2xl p-5 sm:p-6 ${
          isDragging ? "ring-2 ring-accent" : ""
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = "";
          }}
        />

        {!file || !activeSheet ? (
          <div className="dot-surface flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong px-4 py-14 text-center">
            <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-white btn-accent-glow">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-foreground sm:text-lg">
              Drop an Excel Workbook (.XLSX / .XLS)
            </h2>
            <p className="mt-1.5 max-w-md text-xs text-foreground-muted sm:text-sm">
              Switch between multiple sheets, preview Bengali &amp; English columns live, and export clean UTF-8 BOM CSV files locally.
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              <Upload className="h-4 w-4" />
              Choose Excel File
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-foreground">{file.name}</div>
                <div className="text-xs text-foreground-muted">
                  {sheets.length} sheet{sheets.length === 1 ? "" : "s"} • Active:{" "}
                  <strong className="text-foreground">{activeSheet.rowCount} rows × {activeSheet.colCount} cols</strong>{" "}
                  ({formatBytes(file.size)})
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface"
                >
                  Change File
                </button>
                {sheets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => void handleDownloadAllZip()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-subtle"
                  >
                    <FileArchive className="h-3.5 w-3.5 text-accent" />
                    All Sheets (.ZIP)
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownloadActive}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download .CSV
                </button>
              </div>
            </div>

            {/* Sheet Tabs + Delimiter Options */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {sheets.map((s, idx) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      idx === activeIdx
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border bg-surface-subtle text-foreground-secondary hover:text-foreground"
                    }`}
                  >
                    {s.name}{" "}
                    <span className="font-mono text-[10px] opacity-75">({s.rowCount})</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="flex items-center gap-1.5">
                  <span className="text-foreground-muted">Delimiter</span>
                  <select
                    value={delimiter}
                    onChange={(e) => setDelimiter(e.target.value as "," | ";" | "\t")}
                    className="rounded-lg border border-border bg-surface-subtle px-2 py-1 font-semibold text-foreground"
                  >
                    <option value=",">Comma (,)</option>
                    <option value=";">Semicolon (;)</option>
                    <option value={"\t"}>Tab (TSV)</option>
                  </select>
                </label>

                <label className="flex cursor-pointer items-center gap-1.5 font-medium text-foreground-secondary">
                  <input
                    type="checkbox"
                    checked={includeBom}
                    onChange={(e) => setIncludeBom(e.target.checked)}
                    className="h-3.5 w-3.5 accent-accent"
                  />
                  UTF-8 BOM (Bangla Excel Safe)
                </label>
              </div>
            </div>

            {/* Live Table Preview */}
            <div className="max-h-[380px] overflow-auto rounded-xl border border-border bg-surface">
              {previewRows.length === 0 ? (
                <div className="p-8 text-center text-xs text-foreground-muted">
                  This sheet is empty.
                </div>
              ) : (
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-surface-subtle text-foreground">
                    <tr>
                      <th className="border-b border-r border-border px-2.5 py-2 font-mono text-[11px] text-foreground-muted">
                        #
                      </th>
                      {Array.from({ length: Math.max(1, activeSheet.colCount) }).map((_, cIdx) => (
                        <th
                          key={cIdx}
                          className="border-b border-r border-border px-3 py-2 font-semibold whitespace-nowrap"
                        >
                          {previewRows[0]?.[cIdx] || `Col ${cIdx + 1}`}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.slice(1).map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className="border-b border-border/60 hover:bg-surface-subtle/50"
                      >
                        <td className="border-r border-border px-2.5 py-1.5 font-mono text-[11px] text-foreground-muted">
                          {rIdx + 2}
                        </td>
                        {Array.from({ length: Math.max(1, activeSheet.colCount) }).map((_, cIdx) => (
                          <td
                            key={cIdx}
                            className="max-w-[260px] truncate border-r border-border/60 px-3 py-1.5 text-foreground-secondary"
                          >
                            {row[cIdx] ?? ""}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            {activeSheet.rowCount > 50 && (
              <p className="text-[11px] text-foreground-muted">
                Showing first 50 rows in preview. All {activeSheet.rowCount} rows are included in the downloaded CSV.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
