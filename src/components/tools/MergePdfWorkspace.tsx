"use client";

import { useCallback, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Download,
  FilePlus2,
  FileText,
  Layers,
  Loader2,
  Trash2,
} from "lucide-react";
import { getPdfPageCount, mergePdfFiles } from "@/engines/pdfToolsEngine";
import { downloadBytes, formatBytes } from "@/lib/fileDownload";

interface QueuedPdf {
  id: string;
  file: File;
  pageCount: number | null;
}

export function MergePdfWorkspace() {
  const [items, setItems] = useState<QueuedPdf[]>([]);
  const [outputName, setOutputName] = useState("merged-document");
  const [isDragging, setIsDragging] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const addFiles = useCallback(async (fileList: FileList | File[]) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const incoming = Array.from(fileList).filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (incoming.length === 0) {
      setErrorMsg("Please select valid PDF (.pdf) files.");
      return;
    }

    const newEntries: QueuedPdf[] = [];
    for (const file of incoming) {
      try {
        const count = await getPdfPageCount(file);
        newEntries.push({
          id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
          file,
          pageCount: count,
        });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : `Failed to load ${file.name}`);
      }
    }

    if (newEntries.length > 0) {
      setItems((prev) => [...prev, ...newEntries]);
    }
  }, []);

  const moveItem = useCallback((index: number, delta: -1 | 1) => {
    setItems((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const current = copy[index];
      const swap = copy[target];
      if (!current || !swap) return prev;
      copy[index] = swap;
      copy[target] = current;
      return copy;
    });
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleMerge = useCallback(async () => {
    if (items.length < 2) {
      setErrorMsg("Add at least 2 PDF files to merge.");
      return;
    }
    setErrorMsg(null);
    setStatusMsg(null);
    setIsMerging(true);
    try {
      const bytes = await mergePdfFiles(items.map((i) => i.file));
      const cleanName = (outputName.trim() || "merged-document").replace(/\.pdf$/i, "");
      downloadBytes(bytes, "application/pdf", `${cleanName}.pdf`);
      setStatusMsg(
        `Merged ${items.length} PDFs (${formatBytes(bytes.byteLength)}) locally.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Merge failed.");
    } finally {
      setIsMerging(false);
    }
  }, [items, outputName]);

  const totalPages = items.reduce((acc, i) => acc + (i.pageCount ?? 0), 0);
  const totalBytes = items.reduce((acc, i) => acc + i.file.size, 0);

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

      {statusMsg && (
        <div className="rounded-xl border border-success-border bg-success-soft px-4 py-2.5 text-sm font-medium text-success">
          {statusMsg}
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
          if (e.dataTransfer.files.length > 0) void addFiles(e.dataTransfer.files);
        }}
        className={`studio-elevated rounded-2xl p-5 sm:p-6 ${
          isDragging ? "ring-2 ring-accent" : ""
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              void addFiles(e.target.files);
            }
            e.target.value = "";
          }}
        />

        {items.length === 0 ? (
          <div className="dot-surface flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong px-4 py-14 text-center">
            <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-white btn-accent-glow">
              <Layers className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-foreground sm:text-lg">
              Drop 2 or More PDFs to Merge
            </h2>
            <p className="mt-1.5 max-w-md text-xs text-foreground-muted sm:text-sm">
              Reorder documents in any sequence and combine them into one crisp PDF inside browser memory — zero uploads.
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              <FilePlus2 className="h-4 w-4" />
              Choose PDF Files
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Queue Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div className="text-sm font-semibold text-foreground">
                {items.length} PDF{items.length === 1 ? "" : "s"} • {totalPages} total page
                {totalPages === 1 ? "" : "s"} ({formatBytes(totalBytes)})
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface"
                >
                  <FilePlus2 className="h-3.5 w-3.5 text-accent" />
                  Add More PDFs
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setItems([]);
                    setStatusMsg(null);
                  }}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground-muted hover:text-destructive"
                >
                  Clear All
                </button>
              </div>
            </div>

            {/* Ordered List */}
            <ul className="space-y-2">
              {items.map((item, idx) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle/60 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft font-mono text-xs font-bold text-accent">
                      {idx + 1}
                    </span>
                    <FileText className="h-4 w-4 shrink-0 text-foreground-muted" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-foreground">
                        {item.file.name}
                      </div>
                      <div className="text-xs text-foreground-muted">
                        {item.pageCount ?? "?"} page{item.pageCount === 1 ? "" : "s"} •{" "}
                        {formatBytes(item.file.size)}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      aria-label={`Move ${item.file.name} up`}
                      className="rounded-lg border border-border bg-surface p-1.5 text-foreground-muted hover:text-foreground disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      aria-label={`Move ${item.file.name} down`}
                      className="rounded-lg border border-border bg-surface p-1.5 text-foreground-muted hover:text-foreground disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      className="rounded-lg border border-border bg-surface p-1.5 text-foreground-muted hover:border-destructive-border hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            {/* Output Controls */}
            <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-end sm:justify-between">
              <label className="w-full space-y-1 text-xs sm:max-w-xs">
                <span className="font-medium text-foreground-muted">Output File Name</span>
                <div className="flex items-center rounded-xl border border-border bg-surface-subtle px-3 py-2">
                  <input
                    type="text"
                    value={outputName}
                    onChange={(e) => setOutputName(e.target.value)}
                    className="w-full bg-transparent text-sm text-foreground outline-none"
                    placeholder="merged-document"
                  />
                  <span className="font-mono text-xs text-foreground-muted">.pdf</span>
                </div>
              </label>

              <button
                type="button"
                disabled={items.length < 2 || isMerging}
                onClick={() => void handleMerge()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isMerging ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Merging…
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    Merge &amp; Download PDF
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
