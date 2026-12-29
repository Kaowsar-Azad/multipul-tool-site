"use client";

import { useCallback, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Download,
  FileArchive,
  Loader2,
  Scissors,
  Upload,
} from "lucide-react";
import {
  extractPdfPages,
  parsePageRangeSpec,
  renderPdfThumbnails,
  splitPdfToZipBlob,
  type PdfPageThumb,
} from "@/engines/pdfToolsEngine";
import { downloadBlob, downloadBytes, formatBytes, stripExtension } from "@/lib/fileDownload";

export function SplitPdfWorkspace() {
  const [file, setFile] = useState<File | null>(null);
  const [thumbs, setThumbs] = useState<PdfPageThumb[]>([]);
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
  const [rangeInput, setRangeInput] = useState("");
  const [progress, setProgress] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const loadPdf = useCallback(async (pdfFile: File) => {
    if (pdfFile.type !== "application/pdf" && !pdfFile.name.toLowerCase().endsWith(".pdf")) {
      setErrorMsg("Please choose a valid .pdf document.");
      return;
    }
    setErrorMsg(null);
    setFile(pdfFile);
    setThumbs([]);
    setSelectedPages(new Set());
    setRangeInput("");
    setIsBusy(true);
    setProgress("Reading PDF pages…");

    try {
      const rendered = await renderPdfThumbnails(pdfFile, 0.42, (curr, total) => {
        setProgress(`Rendering preview ${curr} / ${total}…`);
      });
      setThumbs(rendered);
      if (rendered.length > 0) {
        setSelectedPages(new Set([1]));
        setRangeInput("1");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not render PDF.");
      setFile(null);
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  }, []);

  const syncRangeText = useCallback((pages: Set<number>) => {
    const sorted = Array.from(pages).sort((a, b) => a - b);
    setRangeInput(sorted.join(", "));
  }, []);

  const togglePage = useCallback(
    (pageNum: number) => {
      setSelectedPages((prev) => {
        const next = new Set(prev);
        if (next.has(pageNum)) next.delete(pageNum);
        else next.add(pageNum);
        syncRangeText(next);
        return next;
      });
    },
    [syncRangeText]
  );

  const applyRangeSpec = useCallback(() => {
    if (thumbs.length === 0) return;
    setErrorMsg(null);
    try {
      const parsed = parsePageRangeSpec(rangeInput, thumbs.length);
      setSelectedPages(new Set(parsed));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Invalid page range.");
    }
  }, [rangeInput, thumbs.length]);

  const handleExtractSelected = useCallback(async () => {
    if (!file) return;
    setErrorMsg(null);
    let pages = Array.from(selectedPages).sort((a, b) => a - b);
    if (rangeInput.trim()) {
      try {
        pages = parsePageRangeSpec(rangeInput, thumbs.length);
        setSelectedPages(new Set(pages));
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Invalid page range.");
        return;
      }
    }
    if (pages.length === 0) {
      setErrorMsg("Select at least 1 page to extract.");
      return;
    }

    setIsBusy(true);
    setProgress("Building extracted PDF…");
    try {
      const outBytes = await extractPdfPages(file, pages);
      downloadBytes(outBytes, "application/pdf", `${stripExtension(file.name)}-extracted.pdf`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Extraction failed.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  }, [file, selectedPages, rangeInput, thumbs.length]);

  const handleSplitAllZip = useCallback(async () => {
    if (!file) return;
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const zipBlob = await splitPdfToZipBlob(file, (curr, total) => {
        setProgress(`Splitting page ${curr} / ${total}…`);
      });
      downloadBlob(zipBlob, `${stripExtension(file.name)}-split-pages.zip`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Split failed.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  }, [file]);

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
          if (f) void loadPdf(f);
        }}
        className={`studio-elevated rounded-2xl p-5 sm:p-6 ${
          isDragging ? "ring-2 ring-accent" : ""
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void loadPdf(f);
            e.target.value = "";
          }}
        />

        {!file ? (
          <div className="dot-surface flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong px-4 py-14 text-center">
            <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-white btn-accent-glow">
              <Scissors className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-foreground sm:text-lg">
              Drop a PDF to Split or Extract Pages
            </h2>
            <p className="mt-1.5 max-w-md text-xs text-foreground-muted sm:text-sm">
              Click visual thumbnails, enter ranges like <code className="font-mono">1-3, 5</code>, or split every page into a ZIP archive locally.
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              <Upload className="h-4 w-4" />
              Choose PDF
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-foreground">{file.name}</div>
                <div className="text-xs text-foreground-muted">
                  {thumbs.length} page{thumbs.length === 1 ? "" : "s"} • {formatBytes(file.size)} •{" "}
                  <strong className="text-accent">{selectedPages.size} selected</strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface"
                >
                  Change PDF
                </button>
                <button
                  type="button"
                  disabled={isBusy || thumbs.length === 0}
                  onClick={() => void handleSplitAllZip()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-subtle disabled:opacity-50"
                >
                  <FileArchive className="h-3.5 w-3.5 text-accent" />
                  Split Every Page (.ZIP)
                </button>
                <button
                  type="button"
                  disabled={isBusy || selectedPages.size === 0}
                  onClick={() => void handleExtractSelected()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
                >
                  {isBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  Extract Selected ({selectedPages.size})
                </button>
              </div>
            </div>

            {/* Range Input & Quick Selectors */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-1 items-center gap-2">
                <input
                  type="text"
                  value={rangeInput}
                  onChange={(e) => setRangeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") applyRangeSpec();
                  }}
                  placeholder="Page range e.g. 1-3, 5, 8"
                  className="w-full max-w-sm rounded-xl border border-border bg-surface-subtle px-3 py-1.5 font-mono text-xs text-foreground sm:text-sm"
                />
                <button
                  type="button"
                  onClick={applyRangeSpec}
                  className="rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-subtle"
                >
                  Apply Range
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    const all = new Set(thumbs.map((t) => t.pageNumber));
                    setSelectedPages(all);
                    syncRangeText(all);
                  }}
                  className="rounded-lg border border-border px-2.5 py-1 font-medium text-foreground-secondary hover:bg-surface-subtle"
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const odd = new Set(
                      thumbs.filter((t) => t.pageNumber % 2 === 1).map((t) => t.pageNumber)
                    );
                    setSelectedPages(odd);
                    syncRangeText(odd);
                  }}
                  className="rounded-lg border border-border px-2.5 py-1 font-medium text-foreground-secondary hover:bg-surface-subtle"
                >
                  Odd
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const even = new Set(
                      thumbs.filter((t) => t.pageNumber % 2 === 0).map((t) => t.pageNumber)
                    );
                    setSelectedPages(even);
                    syncRangeText(even);
                  }}
                  className="rounded-lg border border-border px-2.5 py-1 font-medium text-foreground-secondary hover:bg-surface-subtle"
                >
                  Even
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPages(new Set());
                    setRangeInput("");
                  }}
                  className="rounded-lg border border-border px-2.5 py-1 font-medium text-foreground-muted hover:text-destructive"
                >
                  Clear
                </button>
              </div>
            </div>

            {progress && (
              <div className="flex items-center gap-2 rounded-xl border border-accent-soft-border bg-accent-soft px-3.5 py-2 text-xs font-medium text-accent">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {progress}
              </div>
            )}

            {/* Thumbnail Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {thumbs.map((thumb) => {
                const isSelected = selectedPages.has(thumb.pageNumber);
                return (
                  <button
                    key={thumb.pageNumber}
                    type="button"
                    onClick={() => togglePage(thumb.pageNumber)}
                    className={`group relative overflow-hidden rounded-xl border p-2 text-left transition-all ${
                      isSelected
                        ? "border-accent bg-accent-soft ring-2 ring-accent/30"
                        : "border-border bg-surface-subtle/50 hover:border-border-strong"
                    }`}
                  >
                    <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={thumb.dataUrl}
                        alt={`Page ${thumb.pageNumber}`}
                        className="h-full w-full object-contain"
                      />
                      <span
                        className={`absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold ${
                          isSelected
                            ? "border-accent bg-accent text-white"
                            : "border-border-strong bg-white/90 text-transparent"
                        }`}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                    </div>
                    <div className="mt-1.5 text-center font-mono text-xs font-semibold text-foreground">
                      Page {thumb.pageNumber}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
