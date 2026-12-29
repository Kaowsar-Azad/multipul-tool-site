"use client";

import { useCallback, useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  Info,
  Loader2,
  Minimize2,
  Upload,
} from "lucide-react";
import { compressPdfLocally } from "@/engines/pdfToolsEngine";
import { downloadBytes, formatBytes, stripExtension } from "@/lib/fileDownload";

type CompressionPresetId = "strong" | "balanced" | "light";

const PRESETS: Record<
  CompressionPresetId,
  { label: string; desc: string; scale: number; jpegQuality: number }
> = {
  strong: {
    label: "Strong Compression",
    desc: "Smallest KB (~100 DPI, 58% JPG) — ideal for portal caps",
    scale: 1.35,
    jpegQuality: 0.58,
  },
  balanced: {
    label: "Balanced (Recommended)",
    desc: "Crisp readability (~135 DPI, 72% JPG)",
    scale: 1.75,
    jpegQuality: 0.72,
  },
  light: {
    label: "Light Compression",
    desc: "High sharpness (~175 DPI, 84% JPG)",
    scale: 2.2,
    jpegQuality: 0.84,
  },
};

export function CompressPdfWorkspace() {
  const [file, setFile] = useState<File | null>(null);
  const [preset, setPreset] = useState<CompressionPresetId>("balanced");
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [result, setResult] = useState<{
    bytes: Uint8Array;
    originalBytes: number;
    compressedBytes: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = useCallback((incoming: File) => {
    if (
      incoming.type !== "application/pdf" &&
      !incoming.name.toLowerCase().endsWith(".pdf")
    ) {
      setErrorMsg("Please select a valid .pdf document.");
      return;
    }
    setErrorMsg(null);
    setFile(incoming);
    setResult(null);
  }, []);

  const handleCompress = useCallback(async () => {
    if (!file) return;
    setErrorMsg(null);
    setResult(null);
    setIsBusy(true);
    setProgress("Preparing local compression…");

    const cfg = PRESETS[preset];
    try {
      const out = await compressPdfLocally(
        file,
        { scale: cfg.scale, jpegQuality: cfg.jpegQuality },
        (curr, total) => setProgress(`Optimizing page ${curr} of ${total}…`)
      );
      setResult(out);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Compression failed.");
    } finally {
      setIsBusy(false);
      setProgress(null);
    }
  }, [file, preset]);

  const savedPct = result
    ? Math.round(((result.originalBytes - result.compressedBytes) / Math.max(1, result.originalBytes)) * 100)
    : 0;

  return (
    <section className="space-y-4">
      {/* Honest Technical Disclosure */}
      <div className="flex items-start gap-2.5 rounded-xl border border-accent-soft-border bg-accent-soft px-4 py-3 text-xs text-foreground-secondary">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <p>
          <strong className="text-foreground">How local PDF compression works:</strong> To achieve
          real size reductions with zero server uploads, pages are rendered as optimized JPEG images
          and repacked. Scanned PDFs &amp; certificates shrink dramatically (often 50%–80%), while
          text becomes flattened (non-selectable).
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-destructive-border bg-destructive-soft px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Preset Selector */}
      <div className="grid gap-2.5 sm:grid-cols-3">
        {(Object.keys(PRESETS) as CompressionPresetId[]).map((key) => {
          const cfg = PRESETS[key];
          const active = preset === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setPreset(key);
                setResult(null);
              }}
              className={`rounded-xl border px-4 py-3 text-left transition-all ${
                active
                  ? "border-accent bg-accent-soft text-accent shadow-sm"
                  : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-surface-subtle"
              }`}
            >
              <div className="text-xs font-bold sm:text-sm">{cfg.label}</div>
              <div className="mt-0.5 text-[11px] text-foreground-muted">{cfg.desc}</div>
            </button>
          );
        })}
      </div>

      {/* Main Dropzone & Results */}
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

        {!file ? (
          <div className="dot-surface flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong px-4 py-14 text-center">
            <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-white btn-accent-glow">
              <Minimize2 className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-foreground sm:text-lg">
              Drop a Large PDF to Compress Locally
            </h2>
            <p className="mt-1.5 max-w-md text-xs text-foreground-muted sm:text-sm">
              Ideal for heavy scanned documents, NID/certificate PDFs, and email attachments. Runs 100% in your browser.
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              <Upload className="h-4 w-4" />
              Choose PDF File
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle/60 p-4">
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-foreground">{file.name}</div>
                <div className="mt-0.5 font-mono text-xs text-foreground-muted">
                  Original size: {formatBytes(file.size)}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-subtle"
                >
                  Change PDF
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleCompress()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Compressing…
                    </>
                  ) : (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" />
                      Compress Now
                    </>
                  )}
                </button>
              </div>
            </div>

            {progress && (
              <div className="flex items-center gap-2 rounded-xl border border-accent-soft-border bg-accent-soft px-4 py-2.5 text-xs font-medium text-accent">
                <Loader2 className="h-4 w-4 animate-spin" />
                {progress}
              </div>
            )}

            {result && (
              <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-foreground">
                    <span>{formatBytes(result.originalBytes)}</span>
                    <span className="text-foreground-muted">→</span>
                    <span className={savedPct > 0 ? "text-success" : "text-warning"}>
                      {formatBytes(result.compressedBytes)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-xs font-semibold ${
                        savedPct > 0
                          ? "bg-success-soft text-success"
                          : "bg-warning-soft text-warning"
                      }`}
                    >
                      {savedPct > 0 ? `-${savedPct}% saved` : "Already compact"}
                    </span>
                  </div>
                  {savedPct <= 0 && (
                    <p className="text-xs text-warning">
                      This PDF was already tiny (likely pure vector text). Try Strong Compression or keep your original file.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    downloadBytes(
                      result.bytes,
                      "application/pdf",
                      `${stripExtension(file.name)}-compressed.pdf`
                    )
                  }
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
                >
                  <Download className="h-4 w-4" />
                  Download Compressed PDF
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
