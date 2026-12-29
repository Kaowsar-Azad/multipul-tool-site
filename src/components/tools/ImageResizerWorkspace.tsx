"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  FileArchive,
  Link2,
  Loader2,
  Scaling,
  Trash2,
  Unlink2,
  Upload,
} from "lucide-react";
import {
  extForMime,
  loadImageAsset,
  resizeImageToBlob,
  type ImageOutputMime,
  type LoadedImageAsset,
} from "@/engines/imageToolsEngine";
import { zipBlobs } from "@/engines/pdfToolsEngine";
import { downloadBlob, formatBytes, stripExtension } from "@/lib/fileDownload";

interface ResizeQueueItem {
  id: string;
  asset: LoadedImageAsset;
  outBlob: Blob | null;
  outW: number | null;
  outH: number | null;
}

export function ImageResizerWorkspace() {
  const [items, setItems] = useState<ResizeQueueItem[]>([]);
  const [mode, setMode] = useState<"pixels" | "percent">("pixels");
  const [targetW, setTargetW] = useState<number>(1200);
  const [targetH, setTargetH] = useState<number>(800);
  const [lockAspect, setLockAspect] = useState<boolean>(true);
  const [percent, setPercent] = useState<number>(50);
  const [outputMime, setOutputMime] = useState<ImageOutputMime>("image/jpeg");
  const [quality, setQuality] = useState<number>(0.9);
  const [isBusy, setIsBusy] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const itemsRef = useRef<ResizeQueueItem[]>([]);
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
      setErrorMsg("Please choose JPG, PNG, or WebP images.");
      return;
    }

    const loaded: ResizeQueueItem[] = [];
    for (const f of files) {
      try {
        const asset = await loadImageAsset(f);
        loaded.push({
          id: `${f.name}-${f.size}-${crypto.randomUUID()}`,
          asset,
          outBlob: null,
          outW: null,
          outH: null,
        });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : `Failed to load ${f.name}`);
      }
    }

    if (loaded.length > 0) {
      setItems((prev) => {
        const next = [...prev, ...loaded];
        if (prev.length === 0 && loaded[0]) {
          setTargetW(loaded[0].asset.width);
          setTargetH(loaded[0].asset.height);
        }
        return next;
      });
    }
  }, []);

  const firstAsset = items[0]?.asset ?? null;

  const updateWidth = useCallback(
    (w: number) => {
      setTargetW(w);
      if (lockAspect && firstAsset && firstAsset.width > 0 && w > 0) {
        setTargetH(Math.max(1, Math.round((w * firstAsset.height) / firstAsset.width)));
      }
    },
    [lockAspect, firstAsset]
  );

  const updateHeight = useCallback(
    (h: number) => {
      setTargetH(h);
      if (lockAspect && firstAsset && firstAsset.height > 0 && h > 0) {
        setTargetW(Math.max(1, Math.round((h * firstAsset.width) / firstAsset.height)));
      }
    },
    [lockAspect, firstAsset]
  );

  const runResize = useCallback(async () => {
    if (items.length === 0) return;
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const updated: ResizeQueueItem[] = [];
      for (const item of items) {
        let w: number;
        let h: number;
        if (mode === "percent") {
          const factor = Math.max(5, Math.min(300, percent)) / 100;
          w = Math.max(1, Math.round(item.asset.width * factor));
          h = Math.max(1, Math.round(item.asset.height * factor));
        } else if (lockAspect) {
          w = Math.max(1, Math.round(targetW || item.asset.width));
          h = Math.max(1, Math.round((w * item.asset.height) / Math.max(1, item.asset.width)));
        } else {
          w = Math.max(1, Math.round(targetW || item.asset.width));
          h = Math.max(1, Math.round(targetH || item.asset.height));
        }

        const blob = await resizeImageToBlob(item.asset.img, w, h, outputMime, quality);
        updated.push({ ...item, outBlob: blob, outW: w, outH: h });
      }
      setItems(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Resize failed.");
    } finally {
      setIsBusy(false);
    }
  }, [items, mode, percent, lockAspect, targetW, targetH, outputMime, quality]);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => {
      const found = prev.find((i) => i.id === id);
      if (found) URL.revokeObjectURL(found.asset.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  const clearAll = useCallback(() => {
    setItems((prev) => {
      for (const i of prev) URL.revokeObjectURL(i.asset.previewUrl);
      return [];
    });
  }, []);

  const downloadAllZip = useCallback(async () => {
    const ready = items.filter((i) => i.outBlob !== null);
    if (ready.length === 0) return;
    const ext = extForMime(outputMime);
    const zip = await zipBlobs(
      ready.map((i, idx) => ({
        fileName: `${stripExtension(i.asset.file.name)}-${i.outW}x${i.outH}-${idx + 1}.${ext}`,
        blob: i.outBlob!,
      }))
    );
    downloadBlob(zip, "localdesk-resized-images.zip");
  }, [items, outputMime]);

  const readyCount = items.filter((i) => i.outBlob !== null).length;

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

      {/* Resize Controls */}
      <div className="studio-card space-y-4 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-border bg-surface-subtle p-1 text-xs">
            <button
              type="button"
              onClick={() => setMode("pixels")}
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                mode === "pixels" ? "bg-surface text-foreground shadow-sm" : "text-foreground-muted"
              }`}
            >
              Exact Pixels
            </button>
            <button
              type="button"
              onClick={() => setMode("percent")}
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                mode === "percent" ? "bg-surface text-foreground shadow-sm" : "text-foreground-muted"
              }`}
            >
              Percentage (%)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Output format"
              value={outputMime}
              onChange={(e) => setOutputMime(e.target.value as ImageOutputMime)}
              className="rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-semibold text-foreground"
            >
              <option value="image/jpeg">JPG</option>
              <option value="image/png">PNG</option>
              <option value="image/webp">WebP</option>
            </select>
            {outputMime !== "image/png" && (
              <label className="flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-2.5 py-1">
                <span className="text-foreground-muted">Quality</span>
                <input
                  type="range"
                  min={0.4}
                  max={0.98}
                  step={0.04}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-16 accent-accent"
                />
                <span className="font-mono font-semibold text-foreground">
                  {Math.round(quality * 100)}%
                </span>
              </label>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-3.5 sm:flex-row sm:items-end sm:justify-between">
          {mode === "pixels" ? (
            <div className="flex flex-wrap items-end gap-2.5 text-xs">
              <label className="space-y-1">
                <span className="font-medium text-foreground-muted">Width (px)</span>
                <input
                  type="number"
                  min={1}
                  max={8000}
                  value={targetW}
                  onChange={(e) => updateWidth(Number(e.target.value) || 0)}
                  className="block w-28 rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-mono text-sm text-foreground"
                />
              </label>
              <button
                type="button"
                onClick={() => setLockAspect((v) => !v)}
                title={lockAspect ? "Aspect ratio locked" : "Aspect ratio unlocked"}
                className={`mb-0.5 inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold ${
                  lockAspect
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border bg-surface-subtle text-foreground-muted"
                }`}
              >
                {lockAspect ? <Link2 className="h-3.5 w-3.5" /> : <Unlink2 className="h-3.5 w-3.5" />}
                {lockAspect ? "Lock" : "Free"}
              </button>
              <label className="space-y-1">
                <span className="font-medium text-foreground-muted">Height (px)</span>
                <input
                  type="number"
                  min={1}
                  max={8000}
                  value={targetH}
                  onChange={(e) => updateHeight(Number(e.target.value) || 0)}
                  className="block w-28 rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-mono text-sm text-foreground"
                />
              </label>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-foreground-secondary">Scale:</span>
              {[25, 50, 75, 125].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setPercent(pct)}
                  className={`rounded-lg border px-2.5 py-1.5 font-mono font-semibold ${
                    percent === pct
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border bg-surface-subtle text-foreground-muted"
                  }`}
                >
                  {pct}%
                </button>
              ))}
              <input
                type="number"
                min={5}
                max={300}
                value={percent}
                onChange={(e) => setPercent(Number(e.target.value) || 50)}
                className="w-20 rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-mono text-sm text-foreground"
              />
            </div>
          )}

          <button
            type="button"
            disabled={items.length === 0 || isBusy}
            onClick={() => void runResize()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
          >
            {isBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Resizing…
              </>
            ) : (
              <>
                <Scaling className="h-4 w-4" />
                Resize {items.length > 0 ? `(${items.length})` : "Images"}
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
              <Scaling className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-foreground sm:text-lg">
              Drop One or More Images to Resize
            </h2>
            <p className="mt-1.5 max-w-md text-xs text-foreground-muted sm:text-sm">
              Change pixel dimensions or scale by percentage with aspect-ratio lock and JPG / PNG / WebP conversion.
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              <Upload className="h-4 w-4" />
              Select Images
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <span className="text-xs font-semibold text-foreground">
                {items.length} image{items.length === 1 ? "" : "s"} queued
              </span>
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
                    onClick={() => void downloadAllZip()}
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
                            {item.asset.width}×{item.asset.height} ({formatBytes(item.asset.file.size)})
                          </span>
                          {item.outBlob && (
                            <span className="rounded-md bg-success-soft px-1.5 py-0.5 font-semibold text-success">
                              → {item.outW}×{item.outH} ({formatBytes(item.outBlob.size)})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {item.outBlob && (
                        <button
                          type="button"
                          onClick={() =>
                            downloadBlob(
                              item.outBlob!,
                              `${stripExtension(item.asset.file.name)}-${item.outW}x${item.outH}.${ext}`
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
