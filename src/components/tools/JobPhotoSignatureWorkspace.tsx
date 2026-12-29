"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  Image as ImageIcon,
  RotateCcw,
  Sliders,
  Upload,
  AlertCircle,
} from "lucide-react";
import {
  compressCanvasToMaxKb,
  loadImageAsset,
  renderFramedPhotoCanvas,
  type LoadedImageAsset,
} from "@/engines/imageToolsEngine";
import { downloadBlob, formatBytes, stripExtension } from "@/lib/fileDownload";

interface JobPreset {
  id: string;
  label: string;
  sublabel: string;
  width: number;
  height: number;
  maxKb: number;
  fitMode: "cover" | "contain";
  bgColor: string;
}

const PRESETS: readonly JobPreset[] = [
  {
    id: "teletalk-photo",
    label: "Teletalk / BD Govt Photo",
    sublabel: "300 × 300 px • ≤ 100 KB",
    width: 300,
    height: 300,
    maxKb: 100,
    fitMode: "cover",
    bgColor: "#ffffff",
  },
  {
    id: "teletalk-sig",
    label: "Teletalk / BD Govt Signature",
    sublabel: "300 × 80 px • ≤ 60 KB",
    width: 300,
    height: 80,
    maxKb: 60,
    fitMode: "contain",
    bgColor: "#ffffff",
  },
  {
    id: "bank-photo",
    label: "Bank Job Photo",
    sublabel: "300 × 300 px • ≤ 50 KB",
    width: 300,
    height: 300,
    maxKb: 50,
    fitMode: "cover",
    bgColor: "#ffffff",
  },
  {
    id: "custom",
    label: "Custom Size & KB",
    sublabel: "Set exact px & limit",
    width: 300,
    height: 300,
    maxKb: 100,
    fitMode: "cover",
    bgColor: "#ffffff",
  },
];

export function JobPhotoSignatureWorkspace() {
  const [presetId, setPresetId] = useState<string>("teletalk-photo");
  const [width, setWidth] = useState<number>(300);
  const [height, setHeight] = useState<number>(300);
  const [maxKb, setMaxKb] = useState<number>(100);
  const [fitMode, setFitMode] = useState<"cover" | "contain">("cover");
  const [bgColor, setBgColor] = useState<string>("#ffffff");
  const [zoom, setZoom] = useState<number>(1);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);

  const [asset, setAsset] = useState<LoadedImageAsset | null>(null);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputQuality, setOutputQuality] = useState<number>(0.94);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (asset) URL.revokeObjectURL(asset.previewUrl);
    };
  }, [asset]);

  const selectPreset = useCallback((preset: JobPreset) => {
    setPresetId(preset.id);
    if (preset.id !== "custom") {
      setWidth(preset.width);
      setHeight(preset.height);
      setMaxKb(preset.maxKb);
      setFitMode(preset.fitMode);
      setBgColor(preset.bgColor);
    }
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  }, []);

  const handleFile = useCallback(async (file: File) => {
    setErrorMsg(null);
    try {
      const loaded = await loadImageAsset(file);
      setAsset((prev) => {
        if (prev) URL.revokeObjectURL(prev.previewUrl);
        return loaded;
      });
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not load image.");
    }
  }, []);

  useEffect(() => {
    if (!asset) {
      setOutputBlob(null);
      return;
    }

    const safeW = Math.min(2400, Math.max(40, Math.round(width) || 300));
    const safeH = Math.min(2400, Math.max(20, Math.round(height) || 300));
    const safeMaxKb = Math.min(5000, Math.max(5, Math.round(maxKb) || 100));

    let cancelled = false;
    setIsProcessing(true);

    const timer = setTimeout(async () => {
      try {
        const rendered = renderFramedPhotoCanvas(asset.img, {
          outWidth: safeW,
          outHeight: safeH,
          zoom,
          offsetX,
          offsetY,
          bgColor,
          fitMode,
        });

        const preview = previewCanvasRef.current;
        if (preview) {
          preview.width = safeW;
          preview.height = safeH;
          const ctx = preview.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, safeW, safeH);
            ctx.drawImage(rendered, 0, 0);
          }
        }

        const { blob, qualityUsed } = await compressCanvasToMaxKb(
          rendered,
          safeMaxKb,
          "image/jpeg"
        );
        if (!cancelled) {
          setOutputBlob(blob);
          setOutputQuality(qualityUsed);
          setIsProcessing(false);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : "Render failed.");
          setIsProcessing(false);
        }
      }
    }, 60);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [asset, width, height, maxKb, zoom, offsetX, offsetY, bgColor, fitMode]);

  const handleDownload = useCallback(() => {
    if (!outputBlob || !asset) return;
    const base = stripExtension(asset.file.name);
    const suffix = presetId === "teletalk-sig" ? `signature-${width}x${height}` : `photo-${width}x${height}`;
    downloadBlob(outputBlob, `${base}-${suffix}.jpg`);
  }, [outputBlob, asset, presetId, width, height]);

  const fitsLimit = outputBlob ? outputBlob.size <= maxKb * 1024 : false;

  return (
    <section className="space-y-4">
      {/* Preset Bar */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {PRESETS.map((preset) => {
          const active = presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => selectPreset(preset)}
              className={`rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                active
                  ? "border-accent bg-accent-soft text-accent shadow-sm"
                  : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-surface-subtle"
              }`}
            >
              <div className="text-xs font-bold sm:text-sm">{preset.label}</div>
              <div className="mt-0.5 text-[11px] text-foreground-muted">{preset.sublabel}</div>
            </button>
          );
        })}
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

      {/* Main Studio Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Upload & Live Exact Preview */}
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
          className={`studio-elevated dot-surface flex min-h-[340px] flex-col items-center justify-center rounded-2xl p-5 lg:col-span-7 ${
            isDragging ? "ring-2 ring-accent" : ""
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
              e.target.value = "";
            }}
          />

          {!asset ? (
            <div className="max-w-sm text-center">
              <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-white btn-accent-glow">
                <Upload className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-foreground">
                Drop Your Photo or Signature Here
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-foreground-muted">
                Supports JPG, PNG, and WebP. Output is automatically sized to{" "}
                <strong className="text-foreground">
                  {width}×{height}px
                </strong>{" "}
                and compressed under{" "}
                <strong className="text-foreground">{maxKb} KB</strong>.
              </p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                <ImageIcon className="h-4 w-4" />
                Choose Image
              </button>
            </div>
          ) : (
            <div className="flex w-full flex-col items-center gap-4">
              <div className="flex w-full items-center justify-between text-xs text-foreground-muted">
                <span className="truncate font-medium text-foreground">
                  {asset.file.name} ({asset.width}×{asset.height})
                </span>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="shrink-0 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-surface-subtle"
                >
                  Replace Photo
                </button>
              </div>

              <div className="flex max-h-[340px] w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-inner">
                <canvas
                  ref={previewCanvasRef}
                  className="max-h-[280px] max-w-full rounded border border-border-strong shadow-sm"
                  style={{
                    width: width >= height ? "min(100%, 340px)" : "auto",
                    height: "auto",
                    aspectRatio: `${Math.max(40, width)} / ${Math.max(20, height)}`,
                  }}
                />
              </div>

              {/* Exact Output Verification Pill */}
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                <span className="rounded-lg border border-border bg-surface px-2.5 py-1 font-mono font-medium text-foreground">
                  {width} × {height} px
                </span>
                {outputBlob && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-semibold ${
                      fitsLimit
                        ? "border-success-border bg-success-soft text-success"
                        : "border-warning-border bg-warning-soft text-warning"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isProcessing ? "Optimizing…" : `${formatBytes(outputBlob.size)} / ${maxKb} KB`}
                    <span className="opacity-75">
                      ({Math.round(outputQuality * 100)}% JPG)
                    </span>
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Framing & Exact Dimension Controls */}
        <div className="studio-card flex flex-col justify-between gap-4 rounded-2xl p-5 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Sliders className="h-4 w-4 text-accent" />
                Dimensions &amp; Framing
              </div>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setOffsetX(0);
                  setOffsetY(0);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-foreground-muted hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            {/* Numeric Inputs */}
            <div className="grid grid-cols-3 gap-2.5">
              <label className="space-y-1 text-xs">
                <span className="font-medium text-foreground-muted">Width (px)</span>
                <input
                  type="number"
                  min={40}
                  max={2400}
                  value={width}
                  onChange={(e) => {
                    setPresetId("custom");
                    setWidth(Number(e.target.value) || 300);
                  }}
                  className="w-full rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-mono text-sm text-foreground"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-foreground-muted">Height (px)</span>
                <input
                  type="number"
                  min={20}
                  max={2400}
                  value={height}
                  onChange={(e) => {
                    setPresetId("custom");
                    setHeight(Number(e.target.value) || 80);
                  }}
                  className="w-full rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-mono text-sm text-foreground"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-foreground-muted">Max KB</span>
                <input
                  type="number"
                  min={5}
                  max={5000}
                  value={maxKb}
                  onChange={(e) => {
                    setPresetId("custom");
                    setMaxKb(Number(e.target.value) || 100);
                  }}
                  className="w-full rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-mono text-sm text-foreground"
                />
              </label>
            </div>

            {/* Fit Mode + Background Color */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-border bg-surface-subtle p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setFitMode("cover")}
                  className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                    fitMode === "cover"
                      ? "bg-surface text-foreground shadow-sm"
                      : "text-foreground-muted"
                  }`}
                >
                  Fill Crop (Photo)
                </button>
                <button
                  type="button"
                  onClick={() => setFitMode("contain")}
                  className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                    fitMode === "contain"
                      ? "bg-surface text-foreground shadow-sm"
                      : "text-foreground-muted"
                  }`}
                >
                  Fit Inside (Signature)
                </button>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-foreground-muted">
                BG
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-7 w-9 cursor-pointer rounded border border-border bg-transparent"
                  aria-label="Background fill color"
                />
              </label>
            </div>

            {/* Sliders */}
            <div className="space-y-3 pt-1">
              <label className="block space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium text-foreground-secondary">Zoom</span>
                  <span className="font-mono text-foreground-muted">{Math.round(zoom * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.5}
                  step={0.02}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full accent-accent"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium text-foreground-secondary">Horizontal Position</span>
                  <span className="font-mono text-foreground-muted">{offsetX}%</span>
                </div>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  step={1}
                  value={offsetX}
                  onChange={(e) => setOffsetX(Number(e.target.value))}
                  className="w-full accent-accent"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium text-foreground-secondary">Vertical Position</span>
                  <span className="font-mono text-foreground-muted">{offsetY}%</span>
                </div>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  step={1}
                  value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                  className="w-full accent-accent"
                />
              </label>
            </div>
          </div>

          <button
            type="button"
            disabled={!outputBlob || isProcessing}
            onClick={handleDownload}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Download Portal-Ready JPG
          </button>
        </div>
      </div>
    </section>
  );
}
