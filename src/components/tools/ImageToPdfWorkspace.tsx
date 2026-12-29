"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Download,
  ImagePlus,
  Loader2,
  Trash2,
} from "lucide-react";
import {
  imagesToPdfBytes,
  type PdfOrientation,
  type PdfPageSizePreset,
} from "@/engines/pdfToolsEngine";
import { downloadBytes, formatBytes } from "@/lib/fileDownload";

interface QueuedImage {
  id: string;
  file: File;
  previewUrl: string;
}

export function ImageToPdfWorkspace() {
  const [images, setImages] = useState<QueuedImage[]>([]);
  const [pageSize, setPageSize] = useState<PdfPageSizePreset>("a4");
  const [orientation, setOrientation] = useState<PdfOrientation>("portrait");
  const [marginPt, setMarginPt] = useState<number>(24);
  const [outputName, setOutputName] = useState("images-document");
  const [isDragging, setIsDragging] = useState(false);
  const [isBuilding, setIsBuilding] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const imagesRef = useRef<QueuedImage[]>([]);
  imagesRef.current = images;

  useEffect(() => {
    return () => {
      for (const item of imagesRef.current) URL.revokeObjectURL(item.previewUrl);
    };
  }, []);

  const addFiles = useCallback((fileList: FileList | File[]) => {
    setErrorMsg(null);
    const valid = Array.from(fileList).filter(
      (f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp)$/i.test(f.name)
    );
    if (valid.length === 0) {
      setErrorMsg("Please select JPG, PNG, or WebP images.");
      return;
    }

    const nextItems: QueuedImage[] = valid.map((file) => ({
      id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...nextItems]);
  }, []);

  const moveImage = useCallback((index: number, delta: -1 | 1) => {
    setImages((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const a = copy[index];
      const b = copy[target];
      if (!a || !b) return prev;
      copy[index] = b;
      copy[target] = a;
      return copy;
    });
  }, []);

  const removeImage = useCallback((id: string) => {
    setImages((prev) => {
      const found = prev.find((i) => i.id === id);
      if (found) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  const clearAll = useCallback(() => {
    setImages((prev) => {
      for (const i of prev) URL.revokeObjectURL(i.previewUrl);
      return [];
    });
  }, []);

  const handleExport = useCallback(async () => {
    if (images.length === 0) return;
    setErrorMsg(null);
    setIsBuilding(true);
    try {
      const bytes = await imagesToPdfBytes(
        images.map((i) => i.file),
        { pageSize, orientation, marginPt }
      );
      const cleanName = (outputName.trim() || "images-document").replace(/\.pdf$/i, "");
      downloadBytes(bytes, "application/pdf", `${cleanName}.pdf`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not generate PDF.");
    } finally {
      setIsBuilding(false);
    }
  }, [images, pageSize, orientation, marginPt, outputName]);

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
          if (e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files);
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
            if (e.target.files && e.target.files.length > 0) addFiles(e.target.files);
            e.target.value = "";
          }}
        />

        {images.length === 0 ? (
          <div className="dot-surface flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong px-4 py-14 text-center">
            <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-white btn-accent-glow">
              <ImagePlus className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-foreground sm:text-lg">
              Drop JPG, PNG, or WebP Photos
            </h2>
            <p className="mt-1.5 max-w-md text-xs text-foreground-muted sm:text-sm">
              Combine receipts, NID scans, or handwritten notes into a clean A4 or Fit-to-Image PDF in seconds.
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              <ImagePlus className="h-4 w-4" />
              Select Images
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Layout Options */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  aria-label="Page size"
                  value={pageSize}
                  onChange={(e) => setPageSize(e.target.value as PdfPageSizePreset)}
                  className="rounded-lg border border-border bg-surface-subtle px-3 py-1.5 font-semibold text-foreground"
                >
                  <option value="a4">A4 Page</option>
                  <option value="letter">US Letter</option>
                  <option value="fit">Fit to Image Size</option>
                </select>

                {pageSize !== "fit" && (
                  <>
                    <select
                      aria-label="Orientation"
                      value={orientation}
                      onChange={(e) => setOrientation(e.target.value as PdfOrientation)}
                      className="rounded-lg border border-border bg-surface-subtle px-3 py-1.5 font-semibold text-foreground"
                    >
                      <option value="portrait">Portrait</option>
                      <option value="landscape">Landscape</option>
                    </select>

                    <select
                      aria-label="Page margin"
                      value={marginPt}
                      onChange={(e) => setMarginPt(Number(e.target.value))}
                      className="rounded-lg border border-border bg-surface-subtle px-3 py-1.5 font-semibold text-foreground"
                    >
                      <option value={0}>No Margin</option>
                      <option value={24}>Normal Margin</option>
                      <option value={44}>Wide Margin</option>
                    </select>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-accent" />
                  Add More
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground-muted hover:text-destructive"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Image Cards Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {images.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface-subtle/50 p-2"
                >
                  <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="h-full w-full object-contain"
                    />
                    <span className="absolute top-1.5 left-1.5 rounded-md bg-black/70 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      #{idx + 1}
                    </span>
                  </div>
                  <div className="mt-2 truncate text-xs font-medium text-foreground">
                    {item.file.name}
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-[11px] text-foreground-muted">
                      {formatBytes(item.file.size)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveImage(idx, -1)}
                        aria-label="Move earlier"
                        className="rounded border border-border bg-surface p-1 text-foreground-muted hover:text-foreground disabled:opacity-35"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => moveImage(idx, 1)}
                        aria-label="Move later"
                        className="rounded border border-border bg-surface p-1 text-foreground-muted hover:text-foreground disabled:opacity-35"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeImage(item.id)}
                        aria-label="Remove image"
                        className="rounded border border-border bg-surface p-1 text-foreground-muted hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Footer Export */}
            <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-end sm:justify-between">
              <label className="w-full space-y-1 text-xs sm:max-w-xs">
                <span className="font-medium text-foreground-muted">Output File Name</span>
                <div className="flex items-center rounded-xl border border-border bg-surface-subtle px-3 py-2">
                  <input
                    type="text"
                    value={outputName}
                    onChange={(e) => setOutputName(e.target.value)}
                    className="w-full bg-transparent text-sm text-foreground outline-none"
                  />
                  <span className="font-mono text-xs text-foreground-muted">.pdf</span>
                </div>
              </label>

              <button
                type="button"
                disabled={isBuilding}
                onClick={() => void handleExport()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
              >
                {isBuilding ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating PDF…
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    Create &amp; Download PDF ({images.length})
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
