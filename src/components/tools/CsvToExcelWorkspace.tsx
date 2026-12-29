"use client";

import { useCallback, useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  parseCsvFileToRows,
  parseCsvTextToRows,
  rowsToXlsxBlob,
} from "@/engines/dataToolsEngine";
import { downloadBlob, stripExtension } from "@/lib/fileDownload";

const SAMPLE_CSV = `Name,নাম (বাংলা),District,Department,Score
Rahim Uddin,রহিম উদ্দিন,Dhaka,Computer Science,92
Farhana Akter,ফারহানা আক্তার,Chattogram,Business Admin,88
Kamrul Hasan,কামরুল হাসান,Cumilla,Electrical Eng.,95`;

export function CsvToExcelWorkspace() {
  const [sourceName, setSourceName] = useState<string>("converted-data");
  const [sheetName, setSheetName] = useState<string>("Sheet1");
  const [rawText, setRawText] = useState<string>("");
  const [rows, setRows] = useState<string[][]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const loadFromText = useCallback(async (text: string, name = "pasted-data") => {
    setErrorMsg(null);
    setRawText(text);
    setSourceName(name);
    if (!text.trim()) {
      setRows([]);
      return;
    }
    try {
      const parsed = await parseCsvTextToRows(text);
      setRows(parsed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not parse CSV text.");
    }
  }, []);

  const handleFile = useCallback(async (file: File) => {
    setErrorMsg(null);
    try {
      const parsed = await parseCsvFileToRows(file);
      const text = await file.text();
      setRawText(text);
      setSourceName(stripExtension(file.name));
      setRows(parsed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not read CSV file.");
    }
  }, []);

  const handleDownload = useCallback(async () => {
    if (rows.length === 0) return;
    setErrorMsg(null);
    try {
      const blob = await rowsToXlsxBlob(rows, sheetName || "Sheet1");
      downloadBlob(blob, `${sourceName || "converted-data"}.xlsx`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Excel export failed.");
    }
  }, [rows, sheetName, sourceName]);

  const maxCols = rows.reduce((m, r) => Math.max(m, r.length), 0);
  const previewRows = rows.slice(0, 50);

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
        className={`studio-elevated space-y-5 rounded-2xl p-5 sm:p-6 ${
          isDragging ? "ring-2 ring-accent" : ""
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv,.tsv,.txt"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = "";
          }}
        />

        {/* Input Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover sm:text-sm"
            >
              <Upload className="h-4 w-4" />
              Upload .CSV File
            </button>
            <button
              type="button"
              onClick={() => void loadFromText(SAMPLE_CSV, "sample-bangla-sheet")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-surface sm:text-sm"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              Try Bangla + English Sample
            </button>
          </div>

          {rows.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setRawText("");
                setRows([]);
              }}
              className="text-xs font-medium text-foreground-muted hover:text-destructive"
            >
              Clear Data
            </button>
          )}
        </div>

        {/* Paste Raw CSV Box */}
        <label className="block space-y-1.5 text-xs">
          <span className="font-semibold text-foreground-secondary">
            Or Paste Raw CSV Data (Drop a .csv file anywhere in this box)
          </span>
          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => void loadFromText(e.target.value, sourceName)}
            placeholder="Column1,Column2,Column3&#10;Value1,Value2,Value3"
            className="w-full rounded-xl border border-border bg-surface-subtle p-3 font-mono text-xs text-foreground outline-none focus:border-accent"
          />
        </label>

        {/* Export Controls & Live Table */}
        {rows.length > 0 && (
          <div className="space-y-4 border-t border-border pt-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex flex-wrap items-end gap-3">
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-foreground-muted">Sheet Tab Name</span>
                  <input
                    type="text"
                    value={sheetName}
                    onChange={(e) => setSheetName(e.target.value)}
                    className="block w-40 rounded-xl border border-border bg-surface-subtle px-3 py-1.5 text-sm text-foreground"
                  />
                </label>
                <span className="rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-mono text-xs text-foreground-secondary">
                  {rows.length} rows × {maxCols} cols
                </span>
              </div>

              <button
                type="button"
                onClick={() => void handleDownload()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                <Download className="h-4 w-4" />
                Download Native .XLSX
              </button>
            </div>

            <div className="max-h-[340px] overflow-auto rounded-xl border border-border bg-surface">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-surface-subtle text-foreground">
                  <tr>
                    <th className="border-b border-r border-border px-2.5 py-2 font-mono text-[11px] text-foreground-muted">
                      #
                    </th>
                    {Array.from({ length: Math.max(1, maxCols) }).map((_, cIdx) => (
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
                    <tr key={rIdx} className="border-b border-border/60 hover:bg-surface-subtle/50">
                      <td className="border-r border-border px-2.5 py-1.5 font-mono text-[11px] text-foreground-muted">
                        {rIdx + 2}
                      </td>
                      {Array.from({ length: Math.max(1, maxCols) }).map((_, cIdx) => (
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
            </div>
          </div>
        )}

        {rows.length === 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-subtle/50 px-4 py-3 text-xs text-foreground-muted">
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-accent" />
            <span>
              Native <code className="font-mono">.xlsx</code> preserves Bengali (বাংলা) and UTF-8
              characters cleanly without Microsoft Excel&apos;s broken encoding issue.
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
