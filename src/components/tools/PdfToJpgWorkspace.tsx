"use client";

import { useCallback, useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  FileArchive,
  FileImage,
  Loader2,
  RefreshCw,
  Upload,
} from "lucide-react";
import {
  pdfToImages,
  zipBlobs,
  type RenderedPdfImage,
} from "@/engines/pdfToolsEngine";
import { downloadBlob, formatBytes, stripExtension } from "@/lib/fileDownload";

export function PdfToJpgWorkspace() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<"jpeg" | "png">("jpeg");
  const [scale, setScale] = useState<number>(2.0);
  const [quality, setQuality] = useState<number>(0.9);
  const [pages, setPages] = useState<RenderedPdfImage[]>([]);
  const [progress, setProgress] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const renderPages = useCallback(
    async (
      targetFile: File,
      fmt: "jpeg" | "png",
      renderScale: number,
      jpgQuality: number
    ) => {
      setErrorMsg(null);
      setIsBusy(true);
      setPages([]);
      setProgress("Loading PDF…");
      try {
        const rendered = await pdfToImages(
          targetFile,
          { format: fmt, scale: renderScale, quality: jpgQuality },
          (curr, total) => setProgress(`Converting page ${curr} of ${total}…`)
        );
        setPages(rendered);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Could not convert PDF.");
      } finally {
        setIsBusy(false);
        setProgress(null);
      }
    },
    []
  );

  const handleFile = useCallback(
    (incoming: File) => {
      if (
        incoming.type !== "application/pdf" &&
        !incoming.name.toLowerCase().endsWith(".pdf")
      ) {
        setErrorMsg("Please select a valid .pdf file.");
        return;
      }
      setFile(incoming);
      void renderPages(incoming, format, scale, quality);
    },
    [format, scale, quality, renderPages]
  );

  const handleDownloadAllZip = useCallback(async () => {
    if (!file || pages.length === 0) return;
    setIsBusy(true);
    setProgress("Packaging ZIP archive…");
    try {
      const zip = await zipBlobs(
        pages.map((p) => ({ fileName: p.fileName, blob: p.blob }))
      );
      downloadBlob(zip, `${stripExtension(file.name)}-images.zip`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "ZIP creation failed.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  }, [file, pages]);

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
          if (f) handleFile(f);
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
            if (f) handleFile(f);
            e.target.value = "";
          }}
        />

        {/* Options Bar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <div className="inline-flex rounded-lg border border-border bg-surface-subtle p-0.5">
              <button
                type="button"
                onClick={() => setFormat("jpeg")}
                className={`rounded-md px-3 py-1 font-semibold ${
                  format === "jpeg"
                    ? "bg-surface text-foreground shadow-sm"
                    : "text-foreground-muted"
                }`}
              >
                JPG
              </button>
              <button
                type="button"
                onClick={() => setFormat("png")}
                className={`rounded-md px-3 py-1 font-semibold ${
                  format === "png"
                    ? "bg-surface text-foreground shadow-sm"
                    : "text-foreground-muted"
                }`}
              >
                PNG (Lossless)
              </button>
            </div>

            <select
              aria-label="Output DPI quality"
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className="rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-semibold text-foreground"
            >
              <option value={1.35}>Compact (100 DPI)</option>
              <option value={2.0}>Standard (150 DPI)</option>
              <option value={2.8}>High Print (210 DPI)</option>
            </select>

            {format === "jpeg" && (
              <label className="flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-2.5 py-1">
                <span className="text-foreground-muted">Quality</span>
                <input
                  type="range"
                  min={0.5}
                  max={0.98}
                  step={0.04}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-20 accent-accent"
                />
                <span className="font-mono font-semibold text-foreground">
                  {Math.round(quality * 100)}%
                </span>
              </label>
            )}
          </div>

          {file && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void renderPages(file, format, scale, quality)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Re-render
              </button>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-subtle"
              >
                Change PDF
              </button>
              {pages.length > 0 && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleDownloadAllZip()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
                >
                  <FileArchive className="h-3.5 w-3.5" />
                  Download All ({pages.length}) .ZIP
                </button>
              )}
            </div>
          )}
        </div>

        {!file ? (
          <div className="dot-surface flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong px-4 py-14 text-center">
            <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-white btn-accent-glow">
              <FileImage className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-foreground sm:text-lg">
              Drop a PDF to Export High-DPI Images
            </h2>
            <p className="mt-1.5 max-w-md text-xs text-foreground-muted sm:text-sm">
              Every page renders locally inside your browser using PDF.js. Save single pages or download all pages as one ZIP.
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
            <div className="text-xs text-foreground-muted">
              File: <strong className="text-foreground">{file.name}</strong> ({formatBytes(file.size)})
            </div>

            {progress && (
              <div className="flex items-center gap-2 rounded-xl border border-accent-soft-border bg-accent-soft px-3.5 py-2.5 text-xs font-medium text-accent">
                <Loader2 className="h-4 w-4 animate-spin" />
                {progress}
              </div>
            )}

            {pages.length > 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {pages.map((p) => (
                  <div
                    key={p.pageNumber}
                    className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface-subtle/50 p-2.5"
                  >
                    <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.dataUrl}
                        alt={`Page ${p.pageNumber}`}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-foreground">
                          Page {p.pageNumber}
                        </div>
                        <div className="font-mono text-[11px] text-foreground-muted">
                          {formatBytes(p.sizeBytes)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadBlob(p.blob, p.fileName)}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-foreground hover:border-accent hover:text-accent"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Save
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
