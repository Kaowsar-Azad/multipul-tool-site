export interface FormPageRender {
  pageIndex: number;
  dataUrl: string;
  widthPx: number;
  heightPx: number;
  pdfWidthPt: number;
  pdfHeightPt: number;
}

export interface LoadedFormDocument {
  fileName: string;
  sourceType: "pdf" | "image" | "demo";
  pages: FormPageRender[];
}

export interface FormTextField {
  id: string;
  pageIndex: number;
  /** Normalized 0..1 X position from left edge of page */
  xPct: number;
  /** Normalized 0..1 Y position from top edge of page */
  yPct: number;
  /** Normalized 0..1 max width for wrapping */
  widthPct: number;
  text: string;
  /** Base font size in relative CSS pixels at 800px reference page width */
  fontSize: number;
  color: string;
  bold?: boolean;
  /** Covers existing underlying text on pre-filled PDFs with clean white fill */
  whiteout?: boolean;
}

const PDF_RENDER_SCALE = 2.0;
const MAX_IMAGE_DIM = 2200;

export async function loadFormDocument(file: File): Promise<LoadedFormDocument> {
  const lower = file.name.toLowerCase();
  const isPdf = file.type === "application/pdf" || lower.endsWith(".pdf");

  if (isPdf) {
    return loadPdfDocument(file);
  }

  if (file.type.startsWith("image/") || /\.(png|jpe?g|webp)$/.test(lower)) {
    return loadImageDocument(file);
  }

  throw new Error("Unsupported file format. Please upload a PDF, PNG, JPG, or WebP form.");
}

async function loadPdfDocument(file: File): Promise<LoadedFormDocument> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
  let pdf;
  try {
    pdf = await loadingTask.promise;
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (name === "PasswordException") {
      throw new Error(
        "This PDF is password-protected. Please unlock it first before opening it here."
      );
    }
    throw err;
  }

  const pages: FormPageRender[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const baseViewport = page.getViewport({ scale: 1.0 });
    const hiResViewport = page.getViewport({ scale: PDF_RENDER_SCALE });

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(hiResViewport.width);
    canvas.height = Math.round(hiResViewport.height);

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not initialize 2D canvas context.");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvas,
      canvasContext: ctx,
      viewport: hiResViewport,
    }).promise;

    pages.push({
      pageIndex: i - 1,
      dataUrl: canvas.toDataURL("image/png"),
      widthPx: canvas.width,
      heightPx: canvas.height,
      pdfWidthPt: baseViewport.width,
      pdfHeightPt: baseViewport.height,
    });
  }

  return {
    fileName: file.name,
    sourceType: "pdf",
    pages,
  };
}

async function loadImageDocument(file: File): Promise<LoadedFormDocument> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(img.naturalWidth, img.naturalHeight));
    const widthPx = Math.max(1, Math.round(img.naturalWidth * scale));
    const heightPx = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = widthPx;
    canvas.height = heightPx;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not initialize 2D canvas context.");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, widthPx, heightPx);
    ctx.drawImage(img, 0, 0, widthPx, heightPx);

    // Map cleanly to A4 width (595.28 pt) preserving exact aspect ratio
    const pdfWidthPt = 595.28;
    const pdfHeightPt = (heightPx / widthPx) * pdfWidthPt;

    return {
      fileName: file.name,
      sourceType: "image",
      pages: [
        {
          pageIndex: 0,
          dataUrl: canvas.toDataURL("image/png"),
          widthPx,
          heightPx,
          pdfWidthPt,
          pdfHeightPt,
        },
      ],
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function createSampleDemoForm(): Promise<LoadedFormDocument> {
  if (typeof document !== "undefined" && "fonts" in document) {
    await document.fonts.ready;
  }

  const widthPx = 1240;
  const heightPx = 1754; // A4 @ 150 DPI
  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create sample form canvas.");

  // Background paper
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, widthPx, heightPx);

  // Subtle top border bar
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(72, 72, widthPx - 144, 10);

  // Header
  ctx.fillStyle = "#0f172a";
  ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
  ctx.fillText("GENERAL APPLICATION & REGISTRATION FORM", 72, 138);

  ctx.fillStyle = "#475569";
  ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    "Sample Printable Form — Click any box below and speak in Bengali or English to fill automatically.",
    72,
    174
  );

  // Divider
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(72, 200);
  ctx.lineTo(widthPx - 72, 200);
  ctx.stroke();

  const drawFieldBox = (
    label: string,
    x: number,
    y: number,
    w: number,
    h: number
  ) => {
    ctx.fillStyle = "#334155";
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(label, x, y - 12);

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.75;
    ctx.strokeRect(x, y, w, h);
  };

  drawFieldBox("1. Applicant Full Name (আবেদনকারীর পূর্ণ নাম)", 72, 260, 1096, 68);
  drawFieldBox("2. Father's / Guardian's Name (পিতা / অভিভাবকের নাম)", 72, 385, 530, 68);
  drawFieldBox("3. Date of Birth (জন্ম তারিখ)", 638, 385, 530, 68);
  drawFieldBox("4. Present Address (বর্তমান ঠিকানা)", 72, 510, 1096, 104);
  drawFieldBox("5. Mobile Number (মোবাইল নম্বর)", 72, 675, 530, 68);
  drawFieldBox("6. Email Address (ইমেইল)", 638, 675, 530, 68);
  drawFieldBox("7. Occupation / Organization (পেশা / প্রতিষ্ঠান)", 72, 800, 1096, 68);
  drawFieldBox("8. Purpose of Application / Additional Notes (আবেদনের উদ্দেশ্য / বিবরণ)", 72, 925, 1096, 230);

  // Declaration
  ctx.fillStyle = "#334155";
  ctx.font = '500 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    "Declaration: I confirm that the information entered above is accurate to the best of my knowledge.",
    72,
    1245
  );

  // Signature & Date lines
  drawFieldBox("Applicant Signature / Name", 72, 1345, 460, 68);
  drawFieldBox("Date", 708, 1345, 460, 68);

  // Footer note
  ctx.fillStyle = "#94a3b8";
  ctx.font = '400 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText("Generated locally in browser by LocalDesk • Zero server upload", 72, 1690);

  return {
    fileName: "sample-application-form.pdf",
    sourceType: "demo",
    pages: [
      {
        pageIndex: 0,
        dataUrl: canvas.toDataURL("image/png"),
        widthPx,
        heightPx,
        pdfWidthPt: 595.28,
        pdfHeightPt: 841.89,
      },
    ],
  };
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image file."));
    img.src = src;
  });
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }

    let current = words[0] ?? "";
    for (let i = 1; i < words.length; i++) {
      const nextWord = words[i] ?? "";
      const candidate = `${current} ${nextWord}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = nextWord;
      }
    }
    lines.push(current);
  }

  return lines;
}

async function compositePageToCanvas(
  page: FormPageRender,
  fields: FormTextField[]
): Promise<HTMLCanvasElement> {
  if (typeof document !== "undefined" && "fonts" in document) {
    await document.fonts.ready;
  }

  const baseImg = await loadHtmlImage(page.dataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = page.widthPx;
  canvas.height = page.heightPx;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable for export.");

  ctx.drawImage(baseImg, 0, 0, page.widthPx, page.heightPx);

  // Scale reference: field.fontSize is defined against an 800px reference page width
  const scaleFactor = page.widthPx / 800;

  for (const field of fields) {
    const content = field.text.trim();
    if (!content && !field.whiteout) continue;

    const scaledFontSize = Math.max(10, Math.round(field.fontSize * scaleFactor));
    const x = Math.round(field.xPct * page.widthPx);
    const y = Math.round(field.yPct * page.heightPx);
    const maxWidth = Math.max(80, Math.round(field.widthPct * page.widthPx));
    const lineHeight = Math.round(scaledFontSize * 1.38);

    ctx.textBaseline = "top";
    ctx.font = `${field.bold ? "700" : "500"} ${scaledFontSize}px "Noto Sans Bengali", "Plus Jakarta Sans", sans-serif`;

    const lines = content ? wrapCanvasLines(ctx, content, maxWidth) : [""];

    if (field.whiteout) {
      const padX = Math.round(4 * scaleFactor);
      const padY = Math.round(3 * scaleFactor);
      const boxHeight = Math.max(lineHeight, lines.length * lineHeight) + padY * 2;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x - padX, y - padY, maxWidth + padX * 2, boxHeight);
    }

    if (content) {
      ctx.fillStyle = field.color;
      lines.forEach((line, idx) => {
        ctx.fillText(line, x, y + idx * lineHeight);
      });
    }
  }

  return canvas;
}

export async function exportFilledPdfBytes(
  doc: LoadedFormDocument,
  fields: FormTextField[]
): Promise<Uint8Array> {
  const { PDFDocument } = await import("pdf-lib");
  const outPdf = await PDFDocument.create();

  for (const page of doc.pages) {
    const pageFields = fields.filter((f) => f.pageIndex === page.pageIndex);
    const composited = await compositePageToCanvas(page, pageFields);
    const pngDataUrl = composited.toDataURL("image/png");
    const pngBytes = dataUrlToUint8Array(pngDataUrl);

    const embeddedPng = await outPdf.embedPng(pngBytes);
    const pdfPage = outPdf.addPage([page.pdfWidthPt, page.pdfHeightPt]);
    pdfPage.drawImage(embeddedPng, {
      x: 0,
      y: 0,
      width: page.pdfWidthPt,
      height: page.pdfHeightPt,
    });
  }

  return outPdf.save();
}

export async function exportFilledPagePngBlob(
  doc: LoadedFormDocument,
  pageIndex: number,
  fields: FormTextField[]
): Promise<Blob> {
  const page = doc.pages[pageIndex];
  if (!page) throw new Error("Selected page not found.");
  const pageFields = fields.filter((f) => f.pageIndex === pageIndex);
  const composited = await compositePageToCanvas(page, pageFields);

  return new Promise<Blob>((resolve, reject) => {
    composited.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not export PNG image."));
    }, "image/png");
  });
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(",");
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
