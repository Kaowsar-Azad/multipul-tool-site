export interface PdfPageThumb {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

export async function getPdfPageCount(file: File): Promise<number> {
  const { PDFDocument } = await import("pdf-lib");
  const bytes = await file.arrayBuffer();
  try {
    const doc = await PDFDocument.load(bytes);
    return doc.getPageCount();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.toLowerCase().includes("encrypt")) {
      throw new Error(`"${file.name}" is encrypted/password-protected. Unlock it first.`);
    }
    throw new Error(`Could not read "${file.name}" as a valid PDF.`);
  }
}

export async function mergePdfFiles(files: File[]): Promise<Uint8Array> {
  if (files.length < 2) {
    throw new Error("Add at least 2 PDF files to merge.");
  }
  const { PDFDocument } = await import("pdf-lib");
  const merged = await PDFDocument.create();

  for (const file of files) {
    const bytes = await file.arrayBuffer();
    let src;
    try {
      src = await PDFDocument.load(bytes);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.toLowerCase().includes("encrypt")) {
        throw new Error(`"${file.name}" is password-protected and cannot be merged.`);
      }
      throw new Error(`"${file.name}" is not a valid PDF file.`);
    }
    const indices = src.getPageIndices();
    const copiedPages = await merged.copyPages(src, indices);
    for (const p of copiedPages) {
      merged.addPage(p);
    }
  }

  return merged.save();
}

export function parsePageRangeSpec(spec: string, totalPages: number): number[] {
  const clean = spec.trim();
  if (!clean) return [];

  const pages = new Set<number>();
  const tokens = clean.split(/[,\s]+/).filter(Boolean);

  for (const token of tokens) {
    if (token.includes("-")) {
      const parts = token.split("-");
      const start = Number(parts[0]);
      const end = Number(parts[1]);
      if (
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        start < 1 ||
        end < 1 ||
        start > totalPages ||
        end > totalPages
      ) {
        throw new Error(`Invalid range "${token}". Enter pages between 1 and ${totalPages}.`);
      }
      const lo = Math.min(start, end);
      const hi = Math.max(start, end);
      for (let p = lo; p <= hi; p++) pages.add(p);
    } else {
      const num = Number(token);
      if (!Number.isInteger(num) || num < 1 || num > totalPages) {
        throw new Error(`Invalid page "${token}". Enter pages between 1 and ${totalPages}.`);
      }
      pages.add(num);
    }
  }

  return Array.from(pages).sort((a, b) => a - b);
}

export async function renderPdfThumbnails(
  file: File,
  scale = 0.45,
  onProgress?: (current: number, total: number) => void
): Promise<PdfPageThumb[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const bytes = await file.arrayBuffer();
  let pdf;
  try {
    pdf = await pdfjs.getDocument({ data: new Uint8Array(bytes) }).promise;
  } catch (err) {
    if (err instanceof Error && err.name === "PasswordException") {
      throw new Error("This PDF is password-protected. Unlock it before uploading.");
    }
    throw err;
  }

  const thumbs: PdfPageThumb[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress?.(i, pdf.numPages);
    const page = await pdf.getPage(i);
    const vp = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(vp.width));
    canvas.height = Math.max(1, Math.round(vp.height));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;

    thumbs.push({
      pageNumber: i,
      dataUrl: canvas.toDataURL("image/jpeg", 0.78),
      width: canvas.width,
      height: canvas.height,
    });
  }
  return thumbs;
}

export async function extractPdfPages(
  file: File,
  oneIndexedPages: number[]
): Promise<Uint8Array> {
  if (oneIndexedPages.length === 0) {
    throw new Error("Select at least 1 page to extract.");
  }
  const { PDFDocument } = await import("pdf-lib");
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes);
  const out = await PDFDocument.create();

  const zeroIndices = oneIndexedPages.map((p) => p - 1);
  const copied = await out.copyPages(src, zeroIndices);
  for (const page of copied) out.addPage(page);
  return out.save();
}

export async function splitPdfToZipBlob(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<Blob> {
  const [{ PDFDocument }, JSZipMod] = await Promise.all([
    import("pdf-lib"),
    import("jszip"),
  ]);
  const JSZip = JSZipMod.default;
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes);
  const total = src.getPageCount();
  const zip = new JSZip();
  const baseName = file.name.replace(/\.pdf$/i, "");

  for (let i = 0; i < total; i++) {
    onProgress?.(i + 1, total);
    const single = await PDFDocument.create();
    const [copied] = await single.copyPages(src, [i]);
    if (copied) single.addPage(copied);
    const singleBytes = await single.save();
    const num = String(i + 1).padStart(String(total).length, "0");
    zip.file(`${baseName}-page-${num}.pdf`, singleBytes);
  }

  return zip.generateAsync({ type: "blob" });
}

export type PdfPageSizePreset = "a4" | "letter" | "fit";
export type PdfOrientation = "portrait" | "landscape";

export async function imagesToPdfBytes(
  files: File[],
  options: {
    pageSize: PdfPageSizePreset;
    orientation: PdfOrientation;
    marginPt: number;
  }
): Promise<Uint8Array> {
  if (files.length === 0) throw new Error("Add at least 1 image first.");
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create();

  for (const file of files) {
    const decoded = await decodeImageToJpegOrPng(file);
    const embedded =
      decoded.kind === "png"
        ? await pdf.embedPng(decoded.bytes)
        : await pdf.embedJpg(decoded.bytes);

    let pageW = embedded.width;
    let pageH = embedded.height;

    if (options.pageSize !== "fit") {
      const baseW = options.pageSize === "a4" ? 595.28 : 612;
      const baseH = options.pageSize === "a4" ? 841.89 : 792;
      pageW = options.orientation === "portrait" ? baseW : baseH;
      pageH = options.orientation === "portrait" ? baseH : baseW;
    }

    const page = pdf.addPage([pageW, pageH]);
    if (options.pageSize === "fit") {
      page.drawImage(embedded, { x: 0, y: 0, width: pageW, height: pageH });
    } else {
      const m = Math.max(0, options.marginPt);
      const availW = Math.max(10, pageW - m * 2);
      const availH = Math.max(10, pageH - m * 2);
      const ratio = Math.min(availW / embedded.width, availH / embedded.height);
      const drawW = embedded.width * ratio;
      const drawH = embedded.height * ratio;
      page.drawImage(embedded, {
        x: (pageW - drawW) / 2,
        y: (pageH - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    }
  }

  return pdf.save();
}

async function decodeImageToJpegOrPng(
  file: File
): Promise<{ kind: "jpg" | "png"; bytes: Uint8Array }> {
  if (file.type === "image/png") {
    return { kind: "png", bytes: new Uint8Array(await file.arrayBuffer()) };
  }
  if (file.type === "image/jpeg" || file.type === "image/jpg") {
    return { kind: "jpg", bytes: new Uint8Array(await file.arrayBuffer()) };
  }

  // Convert WebP or other browser-supported image formats via Canvas to clean JPEG
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not decode "${file.name}".`));
      el.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Encode failed"))), "image/jpeg", 0.92);
    });
    return { kind: "jpg", bytes: new Uint8Array(await blob.arrayBuffer()) };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface RenderedPdfImage {
  pageNumber: number;
  fileName: string;
  dataUrl: string;
  blob: Blob;
  sizeBytes: number;
}

export async function pdfToImages(
  file: File,
  options: {
    format: "jpeg" | "png";
    scale: number;
    quality: number;
  },
  onProgress?: (current: number, total: number) => void
): Promise<RenderedPdfImage[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const bytes = await file.arrayBuffer();
  let pdf;
  try {
    pdf = await pdfjs.getDocument({ data: new Uint8Array(bytes) }).promise;
  } catch (err) {
    if (err instanceof Error && err.name === "PasswordException") {
      throw new Error("This PDF is password-protected. Unlock it first.");
    }
    throw err;
  }

  const baseName = file.name.replace(/\.pdf$/i, "");
  const mime = options.format === "png" ? "image/png" : "image/jpeg";
  const ext = options.format === "png" ? "png" : "jpg";
  const results: RenderedPdfImage[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress?.(i, pdf.numPages);
    const page = await pdf.getPage(i);
    const vp = page.getViewport({ scale: options.scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(vp.width));
    canvas.height = Math.max(1, Math.round(vp.height));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Image encode failed."))),
        mime,
        options.format === "jpeg" ? options.quality : undefined
      );
    });
    const dataUrl = canvas.toDataURL(mime, options.format === "jpeg" ? options.quality : undefined);
    const num = String(i).padStart(String(pdf.numPages).length, "0");

    results.push({
      pageNumber: i,
      fileName: `${baseName}-page-${num}.${ext}`,
      dataUrl,
      blob,
      sizeBytes: blob.size,
    });
  }

  return results;
}

export async function zipBlobs(
  items: Array<{ fileName: string; blob: Blob }>
): Promise<Blob> {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();
  for (const item of items) {
    zip.file(item.fileName, item.blob);
  }
  return zip.generateAsync({ type: "blob" });
}

export async function compressPdfLocally(
  file: File,
  options: { scale: number; jpegQuality: number },
  onProgress?: (current: number, total: number) => void
): Promise<{ bytes: Uint8Array; originalBytes: number; compressedBytes: number }> {
  const [pdfjs, { PDFDocument }] = await Promise.all([
    import("pdfjs-dist"),
    import("pdf-lib"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const srcBytes = await file.arrayBuffer();
  let pdf;
  try {
    pdf = await pdfjs.getDocument({ data: new Uint8Array(srcBytes) }).promise;
  } catch (err) {
    if (err instanceof Error && err.name === "PasswordException") {
      throw new Error("This PDF is password-protected. Unlock it first.");
    }
    throw err;
  }

  const outPdf = await PDFDocument.create();

  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress?.(i, pdf.numPages);
    const page = await pdf.getPage(i);
    const baseVp = page.getViewport({ scale: 1.0 });
    const renderVp = page.getViewport({ scale: options.scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(renderVp.width));
    canvas.height = Math.max(1, Math.round(renderVp.height));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport: renderVp }).promise;

    const jpgBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("JPEG encode failed"))),
        "image/jpeg",
        options.jpegQuality
      );
    });
    const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
    const embedded = await outPdf.embedJpg(jpgBytes);
    const outPage = outPdf.addPage([baseVp.width, baseVp.height]);
    outPage.drawImage(embedded, {
      x: 0,
      y: 0,
      width: baseVp.width,
      height: baseVp.height,
    });
  }

  const outBytes = await outPdf.save({ useObjectStreams: true });
  return {
    bytes: outBytes,
    originalBytes: file.size,
    compressedBytes: outBytes.byteLength,
  };
}
