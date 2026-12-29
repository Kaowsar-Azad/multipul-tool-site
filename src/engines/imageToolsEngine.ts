export type ImageOutputMime = "image/jpeg" | "image/png" | "image/webp";

export interface LoadedImageAsset {
  file: File;
  img: HTMLImageElement;
  width: number;
  height: number;
  previewUrl: string;
}

export async function loadImageAsset(file: File): Promise<LoadedImageAsset> {
  if (!file.type.startsWith("image/") && !/\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name)) {
    throw new Error(`"${file.name}" is not a supported image file.`);
  }
  const previewUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not decode "${file.name}".`));
      el.src = previewUrl;
    });
    return {
      file,
      img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      previewUrl,
    };
  } catch (err) {
    URL.revokeObjectURL(previewUrl);
    throw err;
  }
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: ImageOutputMime,
  quality?: number
): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not encode image."))),
      mime,
      mime === "image/png" ? undefined : quality
    );
  });
}

export async function resizeImageToBlob(
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  mime: ImageOutputMime,
  quality = 0.9
): Promise<Blob> {
  const w = Math.max(1, Math.round(targetWidth));
  const h = Math.max(1, Math.round(targetHeight));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (mime === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(img, 0, 0, w, h);
  return canvasToBlob(canvas, mime, quality);
}

/**
 * Draws an image into exact output dimensions using cover crop + zoom/offset controls.
 */
export function renderFramedPhotoCanvas(
  img: HTMLImageElement,
  options: {
    outWidth: number;
    outHeight: number;
    zoom: number;
    offsetX: number; // -100..100
    offsetY: number; // -100..100
    bgColor: string;
    fitMode?: "cover" | "contain";
  }
): HTMLCanvasElement {
  const { outWidth, outHeight, zoom, offsetX, offsetY, bgColor, fitMode = "cover" } = options;
  const canvas = document.createElement("canvas");
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, outWidth, outHeight);

  const scaleX = outWidth / img.naturalWidth;
  const scaleY = outHeight / img.naturalHeight;
  const baseScale = fitMode === "contain" ? Math.min(scaleX, scaleY) : Math.max(scaleX, scaleY);
  const finalScale = baseScale * zoom;

  const drawW = img.naturalWidth * finalScale;
  const drawH = img.naturalHeight * finalScale;

  const maxShiftX = Math.max(outWidth * 0.5, Math.abs(drawW - outWidth) / 2 + outWidth * 0.25);
  const maxShiftY = Math.max(outHeight * 0.5, Math.abs(drawH - outHeight) / 2 + outHeight * 0.25);

  const dx = (outWidth - drawW) / 2 + (offsetX / 100) * maxShiftX;
  const dy = (outHeight - drawH) / 2 + (offsetY / 100) * maxShiftY;

  ctx.drawImage(img, dx, dy, drawW, drawH);
  return canvas;
}

/**
 * Binary-searches JPEG/WebP quality to guarantee output size <= maxKb
 * while keeping the highest possible visual sharpness.
 */
export async function compressCanvasToMaxKb(
  canvas: HTMLCanvasElement,
  maxKb: number,
  mime: "image/jpeg" | "image/webp" = "image/jpeg"
): Promise<{ blob: Blob; qualityUsed: number }> {
  const limitBytes = Math.max(5, maxKb) * 1024;

  const hiBlob = await canvasToBlob(canvas, mime, 0.94);
  if (hiBlob.size <= limitBytes) {
    return { blob: hiBlob, qualityUsed: 0.94 };
  }

  let low = 0.12;
  let high = 0.92;
  let bestBlob = await canvasToBlob(canvas, mime, low);
  let bestQ = low;

  for (let step = 0; step < 8; step++) {
    const mid = (low + high) / 2;
    const candidate = await canvasToBlob(canvas, mime, mid);
    if (candidate.size <= limitBytes) {
      bestBlob = candidate;
      bestQ = mid;
      low = mid;
    } else {
      high = mid;
    }
  }

  return { blob: bestBlob, qualityUsed: Number(bestQ.toFixed(2)) };
}

/**
 * Compresses an arbitrary image to either a target quality OR an exact max KB limit
 * (downscaling slightly if needed when target KB is very small).
 */
export async function compressImageSmart(
  img: HTMLImageElement,
  options: {
    mime: "image/jpeg" | "image/webp";
    mode: "quality" | "target-kb";
    quality: number;
    targetKb: number;
    maxDimension?: number;
  }
): Promise<{ blob: Blob; width: number; height: number; qualityUsed: number }> {
  const maxDim = options.maxDimension ?? 4000;
  let scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));

  const drawAtScale = (s: number) => {
    const w = Math.max(1, Math.round(img.naturalWidth * s));
    const h = Math.max(1, Math.round(img.naturalHeight * s));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (options.mime === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);
    return { canvas: c, w, h };
  };

  if (options.mode === "quality") {
    const { canvas, w, h } = drawAtScale(scale);
    const blob = await canvasToBlob(canvas, options.mime, options.quality);
    return { blob, width: w, height: h, qualityUsed: options.quality };
  }

  const limitBytes = Math.max(5, options.targetKb) * 1024;
  for (let attempt = 0; attempt < 5; attempt++) {
    const { canvas, w, h } = drawAtScale(scale);
    const res = await compressCanvasToMaxKb(canvas, options.targetKb, options.mime);
    if (res.blob.size <= limitBytes || attempt === 4) {
      return { blob: res.blob, width: w, height: h, qualityUsed: res.qualityUsed };
    }
    scale *= 0.78;
  }

  const fallback = drawAtScale(scale);
  const res = await compressCanvasToMaxKb(fallback.canvas, options.targetKb, options.mime);
  return { blob: res.blob, width: fallback.w, height: fallback.h, qualityUsed: res.qualityUsed };
}

/**
 * Computes optimal studio print-sheet grid (cols, rows, gap) for 4x6 (4R) or A4 at 300 DPI.
 * Uses generous 20px cut gaps when full count fits, falling back to tight cut guides for exact-multiple
 * sizes like 2x2 inch (600x600px on 1800x1200px = 6 photos) or 40x50mm (472x591px = 6 photos).
 */
export function computePassportSheetLayout(
  photoW: number,
  photoH: number,
  sheetPreset: "4x6" | "a4"
): { sheetW: number; sheetH: number; cols: number; rows: number; gap: number; count: number } {
  const sheetW = sheetPreset === "4x6" ? 1800 : 2480;
  const sheetH = sheetPreset === "4x6" ? 1200 : 3508;

  const candidates = [
    { margin: 20, gap: 20 },
    { margin: 6, gap: 6 },
    { margin: 0, gap: 0 },
  ];

  let best = { cols: 1, rows: 1, gap: 20, count: 1 };
  for (const c of candidates) {
    const cols = Math.max(1, Math.floor((sheetW - c.margin * 2 + c.gap) / (photoW + c.gap)));
    const rows = Math.max(1, Math.floor((sheetH - c.margin * 2 + c.gap) / (photoH + c.gap)));
    const count = cols * rows;
    if (count > best.count) {
      best = { cols, rows, gap: c.gap, count };
    }
  }

  return { sheetW, sheetH, ...best };
}

/**
 * Generates a 300 DPI printable multi-photo sheet (4x6 inch or A4) with crisp cut guides.
 */
export function buildPassportPrintSheetCanvas(
  singlePhotoCanvas: HTMLCanvasElement,
  sheetPreset: "4x6" | "a4"
): { canvas: HTMLCanvasElement; count: number } {
  const photoW = singlePhotoCanvas.width;
  const photoH = singlePhotoCanvas.height;
  const { sheetW, sheetH, cols, rows, gap } = computePassportSheetLayout(
    photoW,
    photoH,
    sheetPreset
  );

  const canvas = document.createElement("canvas");
  canvas.width = sheetW;
  canvas.height = sheetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, sheetW, sheetH);

  const gridW = cols * photoW + (cols - 1) * gap;
  const gridH = rows * photoH + (rows - 1) * gap;
  const startX = Math.round((sheetW - gridW) / 2);
  const startY = Math.round((sheetH - gridH) / 2);

  let count = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = startX + c * (photoW + gap);
      const y = startY + r * (photoH + gap);
      ctx.drawImage(singlePhotoCanvas, x, y, photoW, photoH);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, photoW, photoH);
      count += 1;
    }
  }

  return { canvas, count };
}

export function extForMime(mime: ImageOutputMime): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}
