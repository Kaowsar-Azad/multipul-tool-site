import type { ToolFaqItem, ToolStepItem } from "@/components/seo/ToolSeoSection";

export type ToolCategory = "core" | "pdf" | "image" | "office" | "utility";

export type ToolIconKey =
  | "file-text"
  | "mic"
  | "transfer"
  | "merge"
  | "split"
  | "minimize"
  | "image-pdf"
  | "pdf-image"
  | "mail-doc"
  | "id-card"
  | "user-square"
  | "resize"
  | "image-compress"
  | "sheet-in"
  | "sheet-out"
  | "qr"
  | "key"
  | "hash";

export interface ToolDefinition {
  id: string;
  row: 1 | 2;
  category: ToolCategory;
  shortLabel: string;
  title: string;
  href: string;
  icon: ToolIconKey;
  tagline: string;
  badge: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  steps: readonly ToolStepItem[];
  highlights: readonly string[];
  faqs: readonly ToolFaqItem[];
}

export const ALL_TOOLS: readonly ToolDefinition[] = [
  // ===================== ROW 1 (9 TOOLS) =====================
  {
    id: "form-filler",
    row: 1,
    category: "core",
    shortLabel: "Form Filler",
    title: "Voice Document & Form Filler",
    href: "/form-filler",
    icon: "file-text",
    tagline: "Open PDF, Word (.docx), Excel (.xlsx/.csv), or photos — click & speak to fill locally.",
    badge: "Zero Server Upload",
    seoTitle: "Voice PDF & Image Form Filler (Bangla to English)",
    seoDescription:
      "Upload a PDF, Word, Excel, or photo form, click any box, speak in Bangla or 100+ languages, auto-translate on-device, and export locally.",
    keywords: ["voice pdf form filler", "fill pdf form by voice", "docx voice editor"],
    steps: [],
    highlights: [],
    faqs: [],
  },
  {
    id: "voice-typing",
    row: 1,
    category: "core",
    shortLabel: "Voice Typing",
    title: "Voice Typing & On-Device Translator",
    href: "/voice-typing",
    icon: "mic",
    tagline: "Dictate in Bengali or 100+ languages with unlimited $0 on-device translation.",
    badge: "Unlimited • Local AI",
    seoTitle: "Free Bangla Voice Typing & Offline Translator",
    seoDescription:
      "Type in Bengali, English, Hindi, or Arabic on any laptop by voice, plus unlimited $0 on-device Bangla-to-English translation.",
    keywords: ["bangla voice typing online", "voice to text online free"],
    steps: [],
    highlights: [],
    faqs: [],
  },
  {
    id: "transfer",
    row: 1,
    category: "core",
    shortLabel: "P2P Transfer",
    title: "Mobile ↔ Laptop Quick Transfer",
    href: "/transfer",
    icon: "transfer",
    tagline: "Direct WebRTC sharing for text, links, photos, and PDFs via 6-digit code or QR.",
    badge: "Encrypted P2P",
    seoTitle: "Mobile to Laptop File & Text Transfer via QR (P2P)",
    seoDescription:
      "Send links, text notes, photos, and PDFs directly between phone and laptop using a 6-digit code or QR scan. No login, zero cloud storage.",
    keywords: ["mobile to laptop file transfer", "qr code file transfer"],
    steps: [],
    highlights: [],
    faqs: [],
  },
  {
    id: "merge-pdf",
    row: 1,
    category: "pdf",
    shortLabel: "Merge PDF",
    title: "Merge PDF Files Online",
    href: "/merge-pdf",
    icon: "merge",
    tagline: "Combine multiple PDF documents in any order — 100% inside your browser.",
    badge: "Zero Upload • Instant",
    seoTitle: "Merge PDF Online Free — Private No-Upload Combiner",
    seoDescription:
      "Combine multiple PDF files into one clean document directly in your browser. Reorder files, check page counts, and download with zero server upload.",
    keywords: ["merge pdf online free", "combine pdf without upload", "private pdf merger"],
    steps: [
      {
        title: "Add Two or More PDFs",
        description: "Drop multiple PDF files or pick them from your computer or phone. Page counts load immediately.",
      },
      {
        title: "Reorder as Needed",
        description: "Use the up/down arrows to arrange your certificates, application forms, or reports in exact order.",
      },
      {
        title: "Download Merged PDF",
        description: "Click Merge PDF to assemble the combined file locally in browser memory with zero quality loss.",
      },
    ],
    highlights: [
      "100% browser-based via pdf-lib — private PDFs never touch an external server",
      "Preserves original vector text, fonts, images, and page dimensions",
      "Reorder or remove files before merging with live total page count",
      "No file-count cap, no watermarks, and no sign-up required",
    ],
    faqs: [
      {
        question: "Are my PDF files uploaded anywhere when merging?",
        answer: "No. Merging runs locally inside your browser tab using pdf-lib. Your certificates and forms stay strictly on your device.",
      },
      {
        question: "Does merging PDFs reduce print quality?",
        answer: "No. Pages are copied directly at the PDF object level without re-rendering, keeping all text selectable and sharp.",
      },
      {
        question: "Can I merge password-protected PDFs?",
        answer: "Encrypted PDFs with open passwords must be unlocked first because browser PDF libraries cannot bypass document encryption.",
      },
    ],
  },
  {
    id: "split-pdf",
    row: 1,
    category: "pdf",
    shortLabel: "Split PDF",
    title: "Split PDF & Extract Pages",
    href: "/split-pdf",
    icon: "split",
    tagline: "Extract specific page ranges or split every page into separate PDF files locally.",
    badge: "Zero Upload • Exact Pages",
    seoTitle: "Split PDF Online Free — Extract Pages Privately",
    seoDescription:
      "Split a PDF by custom page ranges (e.g. 1-3, 5) or extract all pages into a ZIP archive right in your browser with zero server uploads.",
    keywords: ["split pdf online free", "extract pdf pages", "private pdf splitter"],
    steps: [
      {
        title: "Open Your PDF",
        description: "Drop any multi-page PDF locally to see total pages and instant thumbnail previews.",
      },
      {
        title: "Pick Pages or Ranges",
        description: "Click thumbnails to select pages, type a range like 1-3, 5, or split every page individually.",
      },
      {
        title: "Download PDF or ZIP",
        description: "Save selected pages as a single clean PDF or download every page separately inside a ZIP file.",
      },
    ],
    highlights: [
      "Visual page thumbnails rendered locally so you never extract the wrong page",
      "Supports custom page ranges (1-3, 5, 8-10) and click-to-toggle page selection",
      "Option to export extracted pages as one PDF or all pages in a single ZIP archive",
      "Original text quality and layout remain 100% intact",
    ],
    faqs: [
      {
        question: "How do I extract only pages 2 and 4 from a PDF?",
        answer: "Upload the PDF, click pages 2 and 4 (or type 2, 4 in the range box), and click Extract Selected Pages to download a new 2-page PDF.",
      },
      {
        question: "Can I split a 10-page PDF into 10 individual PDF files?",
        answer: "Yes. Click 'Split Every Page (.ZIP)' to generate 10 separate single-page PDFs bundled inside one convenient ZIP download.",
      },
      {
        question: "Is my document kept private?",
        answer: "Yes. Splitting and thumbnail rendering happen entirely inside browser memory with zero cloud uploads.",
      },
    ],
  },
  {
    id: "compress-pdf",
    row: 1,
    category: "pdf",
    shortLabel: "Compress PDF",
    title: "Compress PDF Size Locally",
    href: "/compress-pdf",
    icon: "minimize",
    tagline: "Shrink scanned and image-heavy PDFs for job portals and email — zero uploads.",
    badge: "Client-Side Compression",
    seoTitle: "Compress PDF Online Free — Reduce PDF Size Locally",
    seoDescription:
      "Reduce large scanned PDF files directly in your browser using adjustable JPEG quality and DPI presets. Great for email and portal upload limits.",
    keywords: ["compress pdf online free", "reduce pdf size kb", "private pdf compressor"],
    steps: [
      {
        title: "Drop a Large PDF",
        description: "Load any scanned document, certificate bundle, or image-heavy PDF locally.",
      },
      {
        title: "Choose Compression Level",
        description: "Select Strong (smallest KB), Balanced (recommended), or Light (high sharpness).",
      },
      {
        title: "Compare & Download",
        description: "See the exact before-and-after file size reduction percentage and download your compressed PDF.",
      },
    ],
    highlights: [
      "Often cuts scanned and photographed PDFs by 50%–80% inside the browser",
      "Transparent quality & DPI control so documents stay readable for print and portals",
      "Zero server uploads — ideal for bank statements, NID scans, and transcripts",
      "Honest note: client-side compression rasterizes pages into JPEG images (text is no longer selectable)",
    ],
    faqs: [
      {
        question: "Why does browser PDF compression convert pages to images?",
        answer: "Without a heavy server-side PDF re-encoder, rendering pages to optimized JPEG images is the most reliable way to shrink large scanned PDFs locally. Note that selectable text becomes flattened into crisp page images.",
      },
      {
        question: "Which PDFs compress the most?",
        answer: "Scanned documents, mobile-camera PDFs, and image-heavy presentations see the biggest size reduction (often 50%–80%). Text-only tiny PDFs may already be near minimum size.",
      },
      {
        question: "Are my files sent to a cloud compressor?",
        answer: "Never. Every page is rendered and repacked strictly inside your local browser tab.",
      },
    ],
  },
  {
    id: "image-to-pdf",
    row: 1,
    category: "pdf",
    shortLabel: "Image to PDF",
    title: "Image to PDF Converter",
    href: "/image-to-pdf",
    icon: "image-pdf",
    tagline: "Turn JPG, PNG, or WebP photos into a clean multi-page A4 or fitted PDF.",
    badge: "Multi-Image • Local",
    seoTitle: "Image to PDF Converter Free — JPG & PNG to PDF",
    seoDescription:
      "Convert one or multiple JPG, PNG, and WebP photos into a single printable PDF in your browser. Reorder images, pick A4 or Fit size, zero uploads.",
    keywords: ["image to pdf converter", "jpg to pdf online free", "png to pdf no upload"],
    steps: [
      {
        title: "Select One or More Photos",
        description: "Drop JPG, PNG, or WebP images (like NID scans, receipts, or notes) into the studio.",
      },
      {
        title: "Arrange Order & Page Size",
        description: "Reorder photos and pick A4, US Letter, or Fit-to-Image with clean margins.",
      },
      {
        title: "Create & Download PDF",
        description: "Export a crisp multi-page PDF locally in under a second with zero watermarks.",
      },
    ],
    highlights: [
      "Supports JPG, PNG, and WebP (auto-converts WebP cleanly for universal PDF compatibility)",
      "Choose A4 Portrait, A4 Landscape, US Letter, or Exact Image Size",
      "Reorder or remove photos before building the final PDF",
      "100% browser-side processing — personal photos never leave your device",
    ],
    faqs: [
      {
        question: "Can I combine 10 phone photos into one A4 PDF?",
        answer: "Yes. Drop all photos together, reorder them with the up/down buttons, choose A4 Portrait, and download a single multi-page PDF.",
      },
      {
        question: "Does it support WebP images?",
        answer: "Yes. WebP photos are automatically decoded via browser Canvas and embedded cleanly into the PDF.",
      },
      {
        question: "Are there any watermarks or page limits?",
        answer: "None. The converter is completely free, watermark-free, and runs locally in your browser.",
      },
    ],
  },
  {
    id: "pdf-to-jpg",
    row: 1,
    category: "pdf",
    shortLabel: "PDF to JPG",
    title: "PDF to JPG & PNG Converter",
    href: "/pdf-to-jpg",
    icon: "pdf-image",
    tagline: "Convert every page of a PDF into high-DPI JPG or PNG images (single or ZIP).",
    badge: "High-DPI • Batch ZIP",
    seoTitle: "PDF to JPG Converter Free — High-DPI Local Export",
    seoDescription:
      "Convert PDF pages into crisp JPG or PNG images directly in your browser. Choose resolution, download individual pages, or export all pages as a ZIP.",
    keywords: ["pdf to jpg online free", "pdf to png converter", "save pdf pages as images"],
    steps: [
      {
        title: "Drop Your PDF",
        description: "Open any single or multi-page PDF locally using our built-in PDF.js worker.",
      },
      {
        title: "Choose Format & Sharpness",
        description: "Pick JPG (smaller size) or PNG (lossless) and select Standard (150 DPI) or High (220+ DPI).",
      },
      {
        title: "Save Pages or Download ZIP",
        description: "Download any single page immediately or click Download All (.ZIP) for the entire document.",
      },
    ],
    highlights: [
      "Powered by local PDF.js worker — no external server uploads or queues",
      "Supports both JPG and lossless PNG output at adjustable DPI",
      "Instant visual gallery preview of every rendered page",
      "1-click ZIP bundle export for multi-page PDFs",
    ],
    faqs: [
      {
        question: "Will Bengali fonts in my PDF render properly as JPG?",
        answer: "Yes. PDF.js uses the embedded fonts inside your PDF document so Bengali and English text render cleanly as images.",
      },
      {
        question: "How do I download all pages at once?",
        answer: "After rendering completes, click the 'Download All (.ZIP)' button to get every page numbered cleanly inside one ZIP file.",
      },
      {
        question: "Is my PDF stored on any server?",
        answer: "No. All rendering happens locally inside your browser.",
      },
    ],
  },
  {
    id: "cover-letter",
    row: 1,
    category: "office",
    shortLabel: "Cover Letter",
    title: "Cover Letter Maker + Voice",
    href: "/cover-letter",
    icon: "mail-doc",
    tagline: "Build a clean, print-ready job cover letter with live preview and voice dictation.",
    badge: "3 Templates • Voice Ready",
    seoTitle: "Free Cover Letter Maker — Live Preview & PDF Export",
    seoDescription:
      "Create a clean, job-ready cover letter in minutes with Modern, Classic, and Minimal templates, optional voice dictation, and instant PDF/Print export.",
    keywords: ["free cover letter maker", "job cover letter generator pdf", "voice cover letter builder"],
    steps: [
      {
        title: "Fill Your Details or Dictate",
        description: "Enter your name, target role, company, and body paragraphs — or use the built-in mic button to dictate.",
      },
      {
        title: "Pick a Clean Template",
        description: "Switch between Modern Accent, Classic Serif-Style, and Minimalist ATS-friendly layouts live.",
      },
      {
        title: "Save as PDF or Copy",
        description: "Download a crisp print-ready A4 PDF via browser Print/PDF or copy plain text for email applications.",
      },
    ],
    highlights: [
      "Three recruiter-friendly, ATS-clean letter templates with live A4 preview",
      "Built-in starter templates (Fresh Graduate, Experienced, Internship) to eliminate blank-page stress",
      "Optional voice dictation button right inside the body editor",
      "Auto-saves draft in browser localStorage with zero account wall",
    ],
    faqs: [
      {
        question: "Can I export the cover letter as a clean A4 PDF?",
        answer: "Yes. Click 'Save as PDF' to trigger a clean print layout that hides all website navigation and exports only your formatted cover letter.",
      },
      {
        question: "Does it work for both English and Bengali applications?",
        answer: "Yes. Both Plus Jakarta Sans and Noto Sans Bengali are loaded natively so English and Bengali letters print cleanly.",
      },
      {
        question: "Is my resume or personal contact info saved on a server?",
        answer: "No. Everything stays strictly inside your browser's local storage and can be cleared in one click.",
      },
    ],
  },

  // ===================== ROW 2 (9 TOOLS) =====================
  {
    id: "job-photo-signature",
    row: 2,
    category: "image",
    shortLabel: "Job Photo & Sign",
    title: "Job Photo & Signature Resizer (300×300 / 300×80)",
    href: "/job-photo-signature",
    icon: "id-card",
    tagline: "Resize BD Govt / Teletalk / Bank job photos (300×300 ≤100KB) & signatures (300×80 ≤60KB).",
    badge: "Teletalk & Govt Ready",
    seoTitle: "Job Photo 300x300 & Signature 300x80 Resizer Free",
    seoDescription:
      "Resize your job application photo to 300x300 px (under 100 KB) and signature to 300x80 px (under 60 KB) for Teletalk, BCS, and bank portals locally.",
    keywords: ["300x300 photo resizer", "300x80 signature resizer", "teletalk photo signature maker", "bd govt job photo resize"],
    steps: [
      {
        title: "Choose Photo or Signature Preset",
        description: "Pick Teletalk Photo (300×300px ≤100KB), Teletalk Signature (300×80px ≤60KB), or custom dimensions.",
      },
      {
        title: "Frame with Zoom & Position",
        description: "Upload your photo or paper signature, adjust zoom/position, and see the exact pixel & KB preview live.",
      },
      {
        title: "Auto-Hit Exact KB Limit",
        description: "Click Download JPG — our engine automatically tunes JPEG compression to stay safely under the portal KB cap.",
      },
    ],
    highlights: [
      "Built-in presets for BD Govt / Teletalk (300×300 ≤100KB & 300×80 ≤60KB), Bank, and Custom sizes",
      "Smart binary-search JPEG optimizer hits exact KB limits while maximizing visual sharpness",
      "Live zoom & horizontal/vertical pan controls so faces and signatures are perfectly centered",
      "100% browser-only — personal photos and signatures are never uploaded to any server",
    ],
    faqs: [
      {
        question: "What are the exact Teletalk / BD Govt job photo & signature sizes?",
        answer: "Standard Teletalk portals require a 300×300 pixel JPG photo under 100 KB and a 300×80 pixel JPG signature under 60 KB. Both presets are built right in.",
      },
      {
        question: "Will the downloaded file definitely be under 100 KB / 60 KB?",
        answer: "Yes. Our local compressor automatically adjusts JPEG quality until the exact byte size is below your selected KB limit and displays the final size before download.",
      },
      {
        question: "Are my personal photos and signatures uploaded online?",
        answer: "Never. All cropping and resizing happen inside your browser's HTML5 Canvas.",
      },
    ],
  },
  {
    id: "passport-photo",
    row: 2,
    category: "image",
    shortLabel: "Passport Photo",
    title: "Passport Photo Maker & Print Sheet",
    href: "/passport-photo",
    icon: "user-square",
    tagline: "Create 35×45mm (BD/UK/EU) or 2×2 in (US) passport photos + 4×6 / A4 print sheets.",
    badge: "300 DPI Print Sheet",
    seoTitle: "Passport Photo Maker Free — 35x45mm & 4x6 Print Sheet",
    seoDescription:
      "Crop passport photos to exact 35x45mm (Bangladesh/EU/UK) or 2x2 inch (US/India) dimensions and generate a 300 DPI 4x6 or A4 print sheet locally.",
    keywords: ["passport photo maker online free", "35x45mm passport photo", "4x6 passport print sheet"],
    steps: [
      {
        title: "Upload a Clear Portrait",
        description: "Pick a front-facing photo with even lighting and a plain light background.",
      },
      {
        title: "Select Country Size & Frame",
        description: "Pick 35×45mm (Bangladesh/UK/Schengen), 2×2 in (US/India), or 40×50mm and center using the face guide.",
      },
      {
        title: "Download Single or Print Sheet",
        description: "Save a crisp single digital passport photo OR a ready-to-print 300 DPI 4×6 inch / A4 multi-photo sheet.",
      },
    ],
    highlights: [
      "Accurate 300 DPI dimensions: 35×45mm (413×531px), 2×2 in (600×600px), and 40×50mm (472×591px)",
      "Visual head-and-shoulders alignment overlay for proper framing",
      "Generates ready-to-print 4×6 inch (8 photos) and A4 multi-photo sheets with cut guides",
      "Solid background tint fill for transparent PNG portraits (no heavy AI downloads)",
    ],
    faqs: [
      {
        question: "What size is a standard Bangladesh passport or NID photo?",
        answer: "Standard Bangladesh passport and European/UK visas use 35×45 mm (413×531 px at 300 DPI), which is selected by default.",
      },
      {
        question: "Can I print the 4×6 sheet directly at a photo studio?",
        answer: "Yes. Download the 4×6 inch 300 DPI sheet (1800×1200 px) and print it on standard 4R photo paper with faint cutting guides already spaced cleanly.",
      },
      {
        question: "Does this remove messy backgrounds automatically?",
        answer: "No — to keep the tool instant and lightweight on phones, it focuses on exact 300 DPI cropping, alignment guides, solid background fill for transparent PNGs, and print sheets.",
      },
    ],
  },
  {
    id: "image-resizer",
    row: 2,
    category: "image",
    shortLabel: "Image Resizer",
    title: "Image Resizer (Pixels & %)",
    href: "/image-resizer",
    icon: "resize",
    tagline: "Resize single or multiple images to exact pixels or percentages — JPG, PNG, WebP.",
    badge: "Batch • Aspect Lock",
    seoTitle: "Image Resizer Online Free — Resize by Pixels or %",
    seoDescription:
      "Resize JPG, PNG, and WebP images to exact width and height or percentage scale inside your browser with aspect-ratio lock and zero server uploads.",
    keywords: ["image resizer online free", "resize photo pixels", "batch image resizer browser"],
    steps: [
      {
        title: "Upload One or More Images",
        description: "Drop JPG, PNG, or WebP images locally to view original pixel dimensions.",
      },
      {
        title: "Set Width, Height, or %",
        description: "Enter target pixels with aspect-ratio lock ON (or unlock for exact sizing), or scale by percentage.",
      },
      {
        title: "Export Cleanly",
        description: "Pick JPG, PNG, or WebP and download immediately (or as a ZIP for multiple images).",
      },
    ],
    highlights: [
      "Resize by exact pixel dimensions or percentage scale (25%, 50%, 75%, custom)",
      "Aspect-ratio lock prevents stretched or squished photos",
      "Convert output format between JPG, PNG, and WebP in the same step",
      "Supports batch resizing with single-click ZIP download",
    ],
    faqs: [
      {
        question: "Can I resize multiple images to the same width at once?",
        answer: "Yes. Drop multiple photos, set your target width with Aspect Lock enabled, and download all resized photos together as a ZIP.",
      },
      {
        question: "Does resizing happen on my device?",
        answer: "Yes, via your browser's high-quality HTML5 Canvas smoothing — zero uploads.",
      },
    ],
  },
  {
    id: "image-compressor",
    row: 2,
    category: "image",
    shortLabel: "Image Compressor",
    title: "Image Compressor (JPG / WebP)",
    href: "/image-compressor",
    icon: "image-compress",
    tagline: "Shrink photo file size by quality slider or target KB limit — batch ZIP supported.",
    badge: "Target KB • Zero Upload",
    seoTitle: "Image Compressor Online Free — Compress to Exact KB",
    seoDescription:
      "Compress JPG, PNG, and WebP photos in your browser using a quality slider or exact target KB limit. Compare before/after sizes with zero server uploads.",
    keywords: ["image compressor online free", "compress image to 100kb", "reduce photo size kb"],
    steps: [
      {
        title: "Drop Your Images",
        description: "Add one or multiple photos to see their current sizes in KB/MB.",
      },
      {
        title: "Pick Quality or Target KB",
        description: "Slide compression quality or type an exact target size (like 100 KB or 200 KB).",
      },
      {
        title: "Download Compressed Files",
        description: "Inspect exact size savings and download individual photos or a single ZIP archive.",
      },
    ],
    highlights: [
      "Dual mode: Visual Quality Slider (10%–95%) OR Exact Target KB limit",
      "Real-time before vs after KB savings readout for every image",
      "Supports JPG and modern WebP output for maximum web speed",
      "100% private client-side Canvas processing",
    ],
    faqs: [
      {
        question: "How do I compress a 3 MB phone photo under 200 KB?",
        answer: "Upload the photo, switch to Target KB mode, enter 200, and click Compress. The tool finds the highest visual quality that fits under 200 KB.",
      },
      {
        question: "Which format gives the smallest size?",
        answer: "WebP typically produces 25%–35% smaller files than JPG at the same visual sharpness, while JPG has universal compatibility for older portals.",
      },
    ],
  },
  {
    id: "csv-to-excel",
    row: 2,
    category: "office",
    shortLabel: "CSV to Excel",
    title: "CSV to Excel (.XLSX) Converter",
    href: "/csv-to-excel",
    icon: "sheet-in",
    tagline: "Convert UTF-8 Bengali & English CSV files into clean native .xlsx spreadsheets.",
    badge: "Bangla UTF-8 Safe",
    seoTitle: "CSV to Excel (.XLSX) Converter Free — Bangla Safe",
    seoDescription:
      "Convert CSV files into native Microsoft Excel (.xlsx) workbooks directly in your browser with full UTF-8 Bengali support and live table preview.",
    keywords: ["csv to excel converter online", "csv to xlsx free", "bangla csv to excel"],
    steps: [
      {
        title: "Upload or Paste CSV",
        description: "Drop a .csv file (or paste raw comma-separated data) locally in your browser.",
      },
      {
        title: "Preview Clean Columns",
        description: "Inspect parsed rows, columns, and Bengali/Unicode text right inside the table preview.",
      },
      {
        title: "Download Native .XLSX",
        description: "Export a genuine Microsoft Excel .xlsx workbook with cleanly sized columns.",
      },
    ],
    highlights: [
      "Preserves Bengali and international UTF-8 characters cleanly inside native .xlsx",
      "Instant table preview showing exact row & column counts before export",
      "Supports both file upload and direct raw CSV text paste",
      "Zero server uploads — financial and customer sheets stay private",
    ],
    faqs: [
      {
        question: "Will Bengali text inside my CSV turn into broken symbols in Excel?",
        answer: "No. Converting UTF-8 CSV into a native .xlsx file prevents Microsoft Excel's classic ANSI encoding bug, keeping all Bengali words 100% readable.",
      },
      {
        question: "Can I name the Excel sheet tab?",
        answer: "Yes — enter any custom sheet name before clicking Download .XLSX.",
      },
    ],
  },
  {
    id: "excel-to-csv",
    row: 2,
    category: "office",
    shortLabel: "Excel to CSV",
    title: "Excel (.XLSX) to CSV Converter",
    href: "/excel-to-csv",
    icon: "sheet-out",
    tagline: "Convert multi-sheet Excel workbooks to UTF-8 BOM CSV files cleanly in browser.",
    badge: "Multi-Sheet • UTF-8 BOM",
    seoTitle: "Excel to CSV Converter Free — Multi-Sheet & UTF-8",
    seoDescription:
      "Convert .xlsx or .xls Excel spreadsheets into clean UTF-8 CSV files directly in your browser. Choose any sheet, preview rows, zero server uploads.",
    keywords: ["excel to csv converter", "xlsx to csv online free", "bangla excel to csv"],
    steps: [
      {
        title: "Drop Your Excel File",
        description: "Open any .xlsx or .xls workbook locally using SheetJS in browser memory.",
      },
      {
        title: "Pick Sheet & Delimiter",
        description: "Switch between sheets in multi-tab workbooks, preview the table, and choose UTF-8 BOM.",
      },
      {
        title: "Download Clean .CSV",
        description: "Save the active sheet as .csv or export all sheets cleanly with 1 click.",
      },
    ],
    highlights: [
      "Supports multi-sheet .xlsx and .xls workbooks with instant tab switching",
      "UTF-8 BOM option ensures Bengali & Unicode text opens cleanly back in Excel",
      "Live preview of parsed rows and columns before export",
      "100% local processing — confidential spreadsheets never leave your computer",
    ],
    faqs: [
      {
        question: "What does UTF-8 with BOM mean?",
        answer: "Adding a UTF-8 Byte Order Mark (BOM) tells Microsoft Excel to read Bengali and international characters properly instead of garbling them.",
      },
      {
        question: "Can I convert a specific tab from a multi-sheet Excel file?",
        answer: "Yes. Every sheet tab appears above the preview so you can pick the exact tab to export.",
      },
    ],
  },
  {
    id: "qr-code-maker",
    row: 2,
    category: "utility",
    shortLabel: "QR Code Maker",
    title: "QR Code Maker (PNG & SVG)",
    href: "/qr-code-maker",
    icon: "qr",
    tagline: "Create high-res QR codes for URLs, Wi-Fi, Phone, Email, or Text — PNG & SVG.",
    badge: "No Expiry • PNG & SVG",
    seoTitle: "Free QR Code Generator — Static PNG & SVG (No Expiry)",
    seoDescription:
      "Generate permanent, non-expiring QR codes for URLs, Wi-Fi networks, phone numbers, email, or plain text. Customize colors and download crisp PNG or SVG.",
    keywords: ["free qr code maker", "wifi qr code generator", "static qr code svg png"],
    steps: [
      {
        title: "Pick QR Content Type",
        description: "Choose Website URL, Plain Text, Wi-Fi Login, Phone, or Email.",
      },
      {
        title: "Customize Colors & Margin",
        description: "Pick dark/light contrast colors and error correction level (L/M/Q/H).",
      },
      {
        title: "Download Crisp PNG or SVG",
        description: "Export a sharp 1024px PNG for social/docs or infinite-resolution SVG for print.",
      },
    ],
    highlights: [
      "100% static QR codes — they NEVER expire and never redirect through paid tracking links",
      "Built-in Wi-Fi QR builder so guests scan to join Wi-Fi without typing passwords",
      "Exports both high-resolution PNG and print-ready vector SVG",
      "Generated locally in your browser with zero server logging",
    ],
    faqs: [
      {
        question: "Do QR codes created here ever expire?",
        answer: "Never. Your data is encoded directly inside the QR matrix (static QR), not behind a shortener or subscription redirect.",
      },
      {
        question: "Should I download PNG or SVG for printing?",
        answer: "Use SVG for business cards, banners, and posters because vector graphics scale to any size without blurring. Use PNG for quick digital sharing.",
      },
    ],
  },
  {
    id: "password-generator",
    row: 2,
    category: "utility",
    shortLabel: "Password Gen",
    title: "Secure Password Generator",
    href: "/password-generator",
    icon: "key",
    tagline: "Generate cryptographically strong passwords locally using Web Crypto API.",
    badge: "Web Crypto • Local",
    seoTitle: "Strong Password Generator — Local Web Crypto API",
    seoDescription:
      "Generate cryptographically secure random passwords in your browser using crypto.getRandomValues. Customize length, symbols, strength meter, zero logging.",
    keywords: ["strong password generator", "random password generator secure", "offline password maker"],
    steps: [
      {
        title: "Set Length & Character Rules",
        description: "Pick length (8–64 chars), toggle uppercase, lowercase, numbers, symbols, and avoid confusing characters.",
      },
      {
        title: "Review Strength & Entropy",
        description: "Inspect the real-time entropy bit rating (Weak / Good / Strong / Very Strong).",
      },
      {
        title: "Copy in One Click",
        description: "Copy your password or generate a batch of 5 fresh passwords instantly — nothing is logged.",
      },
    ],
    highlights: [
      "Uses browser crypto.getRandomValues with unbiased rejection sampling (never Math.random)",
      "Option to exclude ambiguous characters (0, O, l, 1, I) for easier reading",
      "Real Shannon entropy bit calculation and visual strength meter",
      "Zero network calls — passwords exist only in your local browser memory",
    ],
    faqs: [
      {
        question: "Are generated passwords ever sent over the internet?",
        answer: "Never. Randomness is generated locally by your operating system's cryptographic engine through window.crypto.getRandomValues.",
      },
      {
        question: "What password length is recommended?",
        answer: "16+ characters with mixed uppercase, lowercase, numbers, and symbols provides ~100+ bits of entropy, which is recommended for important accounts.",
      },
    ],
  },
  {
    id: "word-counter",
    row: 2,
    category: "utility",
    shortLabel: "Word Counter",
    title: "Word & Character Counter (Bangla + English)",
    href: "/word-counter",
    icon: "hash",
    tagline: "Instant word, character, sentence, paragraph, reading time & keyword stats for Bangla & English.",
    badge: "Bangla + English",
    seoTitle: "Word Counter Online Free — Bangla & English Text Stats",
    seoDescription:
      "Count words, characters (with/without spaces), sentences, paragraphs, and reading time accurately for both Bengali (বাংলা) and English locally.",
    keywords: ["word counter online", "bangla word counter", "character counter free"],
    steps: [
      {
        title: "Type or Paste Your Text",
        description: "Paste any article, essay, caption, or Bengali/English document into the clean editor.",
      },
      {
        title: "Inspect Live Metrics",
        description: "View instant word count, character limits (X/Twitter, Meta SEO), reading time, and top keywords.",
      },
      {
        title: "Clean & Copy",
        description: "Remove extra whitespace in 1 click, convert case (for English), or copy your polished text.",
      },
    ],
    highlights: [
      "Accurate Unicode word & Dari (।) sentence counting for both Bengali and English",
      "Live character limit bars for Google Meta Title (60), Meta Description (155), and X/Twitter (280)",
      "Top keyword frequency & density breakdown for SEO writers",
      "Quick text cleanup tools (trim extra spaces, UPPERCASE / Title Case)",
    ],
    faqs: [
      {
        question: "Does this accurately count Bengali (বাংলা) words and sentences?",
        answer: "Yes. It uses Unicode-aware word boundaries and recognizes both Bengali Dari (।) and English punctuation (. ! ?) for accurate sentence counts.",
      },
      {
        question: "Is my pasted writing stored anywhere?",
        answer: "No. Everything is analyzed instantaneously in browser memory with zero network requests.",
      },
    ],
  },
] as const;

export const ROW_1_TOOLS = ALL_TOOLS.filter((t) => t.row === 1);
export const ROW_2_TOOLS = ALL_TOOLS.filter((t) => t.row === 2);

export function getToolById(id: string): ToolDefinition {
  const found = ALL_TOOLS.find((t) => t.id === id);
  if (!found) {
    throw new Error(`Unknown tool id: ${id}`);
  }
  return found;
}
