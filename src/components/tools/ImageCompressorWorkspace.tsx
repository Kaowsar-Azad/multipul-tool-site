"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  FileArchive,
  ImageDown,
  Loader2,
  Trash2,
  Upload,
  Zap,
} from "lucide-react";
import {
  compressImageSmart,
  extForMime,
  loadImageAsset,
  type LoadedImageAsset,
} from "@/engines/imageToolsEngine";
import { zipBlobs } from "@/engines/pdfToolsEngine";
import { downloadBlob, formatBytes, stripExtension } from "@/lib/fileDownload";

interface CompressItem {
  id: string;
  asset: LoadedImageAsset;
  resultBlob: Blob | null;
  resultWidth: number | null;
  resultHeight: number | null;
  qualityUsed: number | null;
}

const TARGET_KB_CHIPS = [50, 100, 200, 500] as const;

export function ImageCompressorWorkspace() {
  const [items, setItems] = useState<CompressItem[]>([]);
  const [mode, setMode] = useState<"quality" | "target-kb">("quality");
  const [quality, setQuality] = useState<number>(0.76);
  const [targetKb, setTargetKb] = useState<number>(150);
  const [outputMime, setOutputMime] = useState<"image/jpeg" | "image/webp">("image/jpeg");
  const [maxDimension, setMaxDimension] = useState<number>(4000);
  const [isBusy, setIsBusy] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const itemsRef = useRef<CompressItem[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) URL.revokeObjectURL(item.asset.previewUrl);
    };
  }, []);

  const addFiles = useCallback(async (fileList: FileList | File[]) => {
    setErrorMsg(null);
    const files = Array.from(fileList).filter(
      (f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|bmp)$/i.test(f.name)
    );
    if (files.length === 0) {
      setErrorMsg("Please select JPG, PNG, or WebP images.");
      return;
    }

    const loaded: CompressItem[] = [];
    for (const f of files) {
      try {
        const asset = await loadImageAsset(f);
        loaded.push({
          id: `${f.name}-${f.size}-${crypto.randomUUID()}`,
          asset,
          resultBlob: null,
          resultWidth: null,
          resultHeight: null,
          qualityUsed: null,
        });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : `Failed to load ${f.name}`);
      }
    }

    if (loaded.length > 0) {
      setItems((prev) => [...prev, ...loaded]);
    }
  }, []);

  const runCompression = useCallback(async () => {
    if (items.length === 0) return;
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const updated: CompressItem[] = [];
      for (const item of items) {
        const res = await compressImageSmart(item.asset.img, {
          mime: outputMime,
          mode,
          quality,
          targetKb: Math.max(10, targetKb || 100),
          maxDimension,
        });
        updated.push({
          ...item,
          resultBlob: res.blob,
          resultWidth: res.width,
          resultHeight: res.height,
          qualityUsed: res.qualityUsed,
        });
      }
      setItems(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Compression failed.");
    } finally {
      setIsBusy(false);
    }
  }, [items, outputMime, mode, quality, targetKb, maxDimension]);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.asset.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  const clearAll = useCallback(() => {
    setItems((prev) => {
      for (const i of prev) URL.revokeObjectURL(i.asset.previewUrl);
      return [];
    });
  }, []);

  const handleDownloadAllZip = useCallback(async () => {
    const ready = items.filter((i) => i.resultBlob !== null);
    if (ready.length === 0) return;
    const ext = extForMime(outputMime);
    const zip = await zipBlobs(
      ready.map((i, idx) => ({
        fileName: `${stripExtension(i.asset.file.name)}-compressed-${idx + 1}.${ext}`,
        blob: i.resultBlob!,
      }))
    );
    downloadBlob(zip, "localdesk-compressed-images.zip");
  }, [items, outputMime]);

  const readyCount = items.filter((i) => i.resultBlob !== null).length;
  const totalOrig = items.reduce((sum, i) => sum + i.asset.file.size, 0);
  const totalOut = items.reduce((sum, i) => sum + (i.resultBlob?.size ?? 0), 0);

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

      {/* Controls Card */}
      <div className="studio-card flex flex-col gap-4 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-border bg-surface-subtle p-1 text-xs">
            <button
              type="button"
              onClick={() => setMode("quality")}
              className={`rounded-lg px-3 py-1.5 font-semibold transition-colors ${
                mode === "quality"
                  ? "bg-surface text-foreground shadow-sm"
                  : "text-foreground-muted"
              }`}
            >
              Quality Slider
            </button>
            <button
              type="button"
              onClick={() => setMode("target-kb")}
              className={`rounded-lg px-3 py-1.5 font-semibold transition-colors ${
                mode === "target-kb"
                  ? "bg-surface text-foreground shadow-sm"
                  : "text-foreground-muted"
              }`}
            >
              Exact Target KB
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Output format"
              value={outputMime}
              onChange={(e) => setOutputMime(e.target.value as "image/jpeg" | "image/webp")}
              className="rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-semibold text-foreground"
            >
              <option value="image/jpeg">JPG (Universal)</option>
              <option value="image/webp">WebP (Smallest)</option>
            </select>

            <select
              aria-label="Max dimension"
              value={maxDimension}
              onChange={(e) => setMaxDimension(Number(e.target.value))}
              className="rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-semibold text-foreground"
            >
              <option value={4000}>Keep Resolution</option>
              <option value={1920}>Max 1920px (HD)</option>
              <option value={1280}>Max 1280px (Web)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          {mode === "quality" ? (
            <label className="flex flex-1 items-center gap-3 text-xs">
              <span className="shrink-0 font-semibold text-foreground-secondary">
                Compression Quality
              </span>
              <input
                type="range"
                min={0.15}
                max={0.95}
                step={0.03}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full max-w-xs accent-accent"
              />
              <span className="w-10 font-mono font-bold text-accent">
                {Math.round(quality * 100)}%
              </span>
            </label>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-foreground-secondary">Max Size:</span>
              <input
                type="number"
                min={10}
                max={10000}
                value={targetKb}
                onChange={(e) => setTargetKb(Number(e.target.value) || 100)}
                className="w-24 rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-mono text-sm text-foreground"
              />
              <span className="font-mono text-foreground-muted">KB</span>
              <div className="flex flex-wrap gap-1">
                {TARGET_KB_CHIPS.map((kb) => (
                  <button
                    key={kb}
                    type="button"
                    onClick={() => setTargetKb(kb)}
                    className={`rounded-md border px-2 py-1 font-mono text-[11px] font-semibold ${
                      targetKb === kb
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border bg-surface-subtle text-foreground-muted hover:text-foreground"
                    }`}
                  >
                    {kb}KB
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={items.length === 0 || isBusy}
            onClick={() => void runCompression()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {isBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Compressing…
              </>
            ) : (
              <>
                <Zap className="h-4 w-4" />
                Compress {items.length > 0 ? `(${items.length})` : "Images"}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Dropzone & Queue */}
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
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) void addFiles(e.target.files);
            e.target.value = "";
          }}
        />

        {items.length === 0 ? (
          <div className="dot-surface flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong px-4 py-14 text-center">
            <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-white btn-accent-glow">
              <ImageDown className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-foreground sm:text-lg">
              Drop Photos to Compress Locally
            </h2>
            <p className="mt-1.5 max-w-md text-xs text-foreground-muted sm:text-sm">
              Shrink photos for websites, WhatsApp, or portal KB limits in seconds. Supports batch JPG/PNG/WebP compression.
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              <Upload className="h-4 w-4" />
              Choose Images
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div className="text-xs font-medium text-foreground-muted">
                {items.length} image{items.length === 1 ? "" : "s"} ({formatBytes(totalOrig)})
                {readyCount === items.length && totalOut > 0 && (
                  <span className="ml-2 font-semibold text-success">
                    → {formatBytes(totalOut)} (
                    {Math.max(0, Math.round((1 - totalOut / Math.max(1, totalOrig)) * 100))}% smaller)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface"
                >
                  + Add More
                </button>
                {readyCount >= 2 && (
                  <button
                    type="button"
                    onClick={() => void handleDownloadAllZip()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary"
                  >
                    <FileArchive className="h-3.5 w-3.5" />
                    Download All (.ZIP)
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearAll}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground-muted hover:text-destructive"
                >
                  Clear
                </button>
              </div>
            </div>

            <ul className="space-y-2.5">
              {items.map((item) => {
                const orig = item.asset.file.size;
                const out = item.resultBlob?.size ?? null;
                const savedPct =
                  out !== null ? Math.round(((orig - out) / Math.max(1, orig)) * 100) : null;
                const ext = extForMime(outputMime);

                return (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle/50 p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.asset.previewUrl}
                        alt={item.asset.file.name}
                        className="h-12 w-12 shrink-0 rounded-lg border border-border object-cover"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-foreground">
                          {item.asset.file.name}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs text-foreground-muted">
                          <span>
                            {item.asset.width}×{item.asset.height} • {formatBytes(orig)}
                          </span>
                          {out !== null && (
                            <span
                              className={`rounded-md px-1.5 py-0.5 font-semibold ${
                                savedPct !== null && savedPct > 0
                                  ? "bg-success-soft text-success"
                                  : "bg-warning-soft text-warning"
                              }`}
                            >
                              → {formatBytes(out)} ({savedPct !== null && savedPct >= 0 ? `-${savedPct}%` : `+${Math.abs(savedPct ?? 0)}%`})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {item.resultBlob && (
                        <button
                          type="button"
                          onClick={() =>
                            downloadBlob(
                              item.resultBlob!,
                              `${stripExtension(item.asset.file.name)}-compressed.${ext}`
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.asset.file.name}`}
                        className="rounded-lg border border-border bg-surface p-1.5 text-foreground-muted hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
