"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  Eye,
  EyeOff,
  Grid2x2,
  RotateCcw,
  Upload,
  UserSquare2,
} from "lucide-react";
import {
  buildPassportPrintSheetCanvas,
  canvasToBlob,
  computePassportSheetLayout,
  loadImageAsset,
  renderFramedPhotoCanvas,
  type LoadedImageAsset,
} from "@/engines/imageToolsEngine";
import { downloadBlob, stripExtension } from "@/lib/fileDownload";

interface PassportPreset {
  id: string;
  label: string;
  dimensions: string;
  widthPx: number;
  heightPx: number;
}

const PASSPORT_PRESETS: readonly PassportPreset[] = [
  {
    id: "bd-eu-35x45",
    label: "BD / UK / EU / Schengen",
    dimensions: "35 × 45 mm (413 × 531 px @ 300 DPI)",
    widthPx: 413,
    heightPx: 531,
  },
  {
    id: "us-in-2x2",
    label: "US / India Passport",
    dimensions: "2 × 2 inch (600 × 600 px @ 300 DPI)",
    widthPx: 600,
    heightPx: 600,
  },
  {
    id: "bd-visa-40x50",
    label: "Standard 40 × 50 mm",
    dimensions: "40 × 50 mm (472 × 591 px @ 300 DPI)",
    widthPx: 472,
    heightPx: 591,
  },
];

export function PassportPhotoWorkspace() {
  const [preset, setPreset] = useState<PassportPreset>(PASSPORT_PRESETS[0]!);
  const [asset, setAsset] = useState<LoadedImageAsset | null>(null);
  const [zoom, setZoom] = useState<number>(1.08);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [bgColor, setBgColor] = useState<string>("#ffffff");
  const [showGuide, setShowGuide] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const cleanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const sheet4x6Count = computePassportSheetLayout(preset.widthPx, preset.heightPx, "4x6").count;
  const sheetA4Count = computePassportSheetLayout(preset.widthPx, preset.heightPx, "a4").count;

  return () => {
      if (asset) URL.revokeObjectURL(asset.previewUrl);
    };
  }, [asset]);

  const handleFile = useCallback(async (file: File) => {
    setErrorMsg(null);
    try {
      const loaded = await loadImageAsset(file);
      setAsset((prev) => {
        if (prev) URL.revokeObjectURL(prev.previewUrl);
        return loaded;
      });
      setZoom(1.08);
      setOffsetX(0);
      setOffsetY(0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not load photo.");
    }
  }, []);

  useEffect(() => {
    if (!asset) {
      cleanCanvasRef.current = null;
      return;
    }

    const rendered = renderFramedPhotoCanvas(asset.img, {
      outWidth: preset.widthPx,
      outHeight: preset.heightPx,
      zoom,
      offsetX,
      offsetY,
      bgColor,
      fitMode: "cover",
    });
    cleanCanvasRef.current = rendered;

    const preview = previewRef.current;
    if (!preview) return;
    preview.width = preset.widthPx;
    preview.height = preset.heightPx;
    const ctx = preview.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(rendered, 0, 0);

    if (showGuide) {
      const w = preset.widthPx;
      const h = preset.heightPx;
      ctx.save();
      ctx.strokeStyle = "rgba(37, 99, 235, 0.72)";
      ctx.lineWidth = Math.max(2, Math.round(w / 180));
      ctx.setLineDash([8, 6]);
      // Oval head guide
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.42, w * 0.27, h * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Eye level horizontal line
      ctx.strokeStyle = "rgba(5, 150, 105, 0.75)";
      ctx.beginPath();
      ctx.moveTo(w * 0.14, h * 0.43);
      ctx.lineTo(w * 0.86, h * 0.43);
      ctx.stroke();
      ctx.restore();
    }
  }, [asset, preset, zoom, offsetX, offsetY, bgColor, showGuide]);

  const downloadSingle = useCallback(async () => {
    if (!cleanCanvasRef.current || !asset) return;
    const blob = await canvasToBlob(cleanCanvasRef.current, "image/jpeg", 0.95);
    downloadBlob(blob, `${stripExtension(asset.file.name)}-passport-${preset.id}.jpg`);
  }, [asset, preset.id]);

  const downloadSheet = useCallback(
    async (sheetType: "4x6" | "a4") => {
      if (!cleanCanvasRef.current || !asset) return;
      const { canvas, count } = buildPassportPrintSheetCanvas(
        cleanCanvasRef.current,
        sheetType
      );
      const blob = await canvasToBlob(canvas, "image/jpeg", 0.95);
      downloadBlob(
        blob,
        `${stripExtension(asset.file.name)}-passport-${sheetType}-${count}pcs.jpg`
      );
    },
    [asset]
  );

  const sheet4x6Count = computePassportSheetLayout(preset.widthPx, preset.heightPx, "4x6").count;
  const sheetA4Count = computePassportSheetLayout(preset.widthPx, preset.heightPx, "a4").count;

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

      {/* Country Size Selector */}
      <div className="grid gap-2.5 sm:grid-cols-3">
        {PASSPORT_PRESETS.map((p) => {
          const active = preset.id === p.id;
          const sheet4x6Count = computePassportSheetLayout(preset.widthPx, preset.heightPx, "4x6").count;
  const sheetA4Count = computePassportSheetLayout(preset.widthPx, preset.heightPx, "a4").count;

  return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p)}
              className={`rounded-xl border px-4 py-2.5 text-left transition-all ${
                active
                  ? "border-accent bg-accent-soft text-accent shadow-sm"
                  : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-surface-subtle"
              }`}
            >
              <div className="text-xs font-bold sm:text-sm">{p.label}</div>
              <div className="mt-0.5 text-[11px] text-foreground-muted">{p.dimensions}</div>
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Live 300 DPI Frame Preview */}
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
          className={`studio-elevated dot-surface flex min-h-[360px] flex-col items-center justify-center rounded-2xl p-5 lg:col-span-7 ${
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
                <UserSquare2 className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-foreground">
                Upload a Front-Facing Portrait
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-foreground-muted">
                Use a photo taken against a plain light wall. Align your face inside the oval guide,
                then export a single 300 DPI photo or a multi-photo 4×6 / A4 studio print sheet.
              </p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                <Upload className="h-4 w-4" />
                Choose Portrait Photo
              </button>
            </div>
          ) : (
            <div className="flex w-full flex-col items-center gap-3.5">
              <div className="flex w-full items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowGuide((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1 font-semibold text-foreground hover:bg-surface-subtle"
                >
                  {showGuide ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {showGuide ? "Hide Face Guide" : "Show Face Guide"}
                </button>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="rounded-lg border border-border bg-surface px-2.5 py-1 font-semibold text-foreground hover:bg-surface-subtle"
                >
                  Replace Photo
                </button>
              </div>

              <div className="rounded-xl border border-border bg-surface p-3 shadow-inner">
                <canvas
                  ref={previewRef}
                  className="max-h-[300px] w-auto rounded border border-border-strong shadow-sm"
                />
              </div>
              <p className="text-[11px] text-foreground-muted">
                Guide lines are only for alignment and are never drawn on your downloaded photo.
              </p>
            </div>
          )}
        </div>

        {/* Right: Framing & Print Sheet Export */}
        <div className="studio-card flex flex-col justify-between gap-5 rounded-2xl p-5 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-foreground">Framing Controls</span>
              <button
                type="button"
                onClick={() => {
                  setZoom(1.08);
                  setOffsetX(0);
                  setOffsetY(0);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-foreground-muted hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium text-foreground-secondary">Zoom</span>
                  <span className="font-mono text-foreground-muted">{Math.round(zoom * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={2.4}
                  step={0.02}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full accent-accent"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium text-foreground-secondary">Left / Right</span>
                  <span className="font-mono text-foreground-muted">{offsetX}%</span>
                </div>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={offsetX}
                  onChange={(e) => setOffsetX(Number(e.target.value))}
                  className="w-full accent-accent"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium text-foreground-secondary">Up / Down</span>
                  <span className="font-mono text-foreground-muted">{offsetY}%</span>
                </div>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                  className="w-full accent-accent"
                />
              </label>

              <div className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle px-3 py-2 text-xs">
                <span className="font-medium text-foreground-secondary">
                  Canvas Fill (for transparent PNGs)
                </span>
                <div className="flex items-center gap-1.5">
                  {["#ffffff", "#e0f2fe", "#dbeafe"].map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setBgColor(hex)}
                      aria-label={`Set background ${hex}`}
                      className={`h-6 w-6 rounded-full border ${
                        bgColor === hex ? "border-accent ring-2 ring-accent/40" : "border-border-strong"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    aria-label="Custom background fill"
                    className="h-6 w-7 cursor-pointer rounded border border-border bg-transparent"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-border pt-4">
            <button
              type="button"
              disabled={!asset}
              onClick={() => void downloadSingle()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Download Single Photo (300 DPI)
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!asset}
                onClick={() => void downloadSheet("4x6")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface disabled:opacity-50"
              >
                <Grid2x2 className="h-3.5 w-3.5 text-accent" />
                4×6 Sheet ({sheet4x6Count} pcs)
              </button>
              <button
                type="button"
                disabled={!asset}
                onClick={() => void downloadSheet("a4")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface disabled:opacity-50"
              >
                <Grid2x2 className="h-3.5 w-3.5 text-accent" />
                A4 Sheet ({sheetA4Count} pcs)
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
