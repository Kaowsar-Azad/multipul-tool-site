import { buildPageMetadata } from "@/config/site";
import { FormFillerWorkspace } from "@/components/tools/FormFillerWorkspace";
import { ToolSeoSection } from "@/components/seo/ToolSeoSection";

export const metadata = buildPageMetadata({
  title: "Voice PDF & Image Form Filler (Bangla to English)",
  description:
    "Upload a PDF or photo form, click any box, speak in Bangla or 100+ languages, auto-translate to English on-device, and export a clean PDF locally.",
  path: "/form-filler",
  keywords: [
    "voice pdf form filler",
    "fill pdf form by voice",
    "bangla voice to english pdf form",
    "edit scanned form image online free",
    "private pdf form filler no upload",
  ],
});

const STEPS = [
  {
    title: "Open Any PDF or Form Photo",
    description:
      "Drop a multi-page PDF or scanned JPG/PNG form from your device — or click Try Sample Demo Form to test immediately.",
  },
  {
    title: "Click a Box & Speak",
    description:
      "Click anywhere on the form to place a text box. Tap Speak in Bengali (or 100+ languages) to fill it in Bengali or auto-translate to English on-device.",
  },
  {
    title: "Adjust & Export Clean PDF",
    description:
      "Drag the handle to fine-tune placement, verify spelling manually, adjust ink color or font size, and download your final PDF or PNG.",
  },
] as const;

const HIGHLIGHTS = [
  "Zero server upload — your PDF or ID form never leaves browser memory",
  "Canvas-based Bengali font compositing prevents broken Bangla conjuncts (যুক্তবর্ণ)",
  "Unlimited on-device Bangla ↔ English translation via Chrome AI or opt-in local WASM",
  "Works on both multi-page PDFs and photographed/scanned paper forms",
  "Full manual text editing so names, dates, and addresses are always exact",
  "Responsive drag-and-drop placement on both laptop mouse and phone touch screens",
] as const;

const FAQS = [
  {
    question: "Are my personal PDF forms uploaded to a server?",
    answer:
      "No. Both PDF rendering (via a local PDF.js worker) and final PDF creation (via HTML5 Canvas + pdf-lib) happen entirely inside your web browser. Your form files never leave your device.",
  },
  {
    question: "Can I speak in Bengali and have the form filled in English?",
    answer:
      "Yes. Choose Bengali (Bangladesh or India) as your spoken language, keep Auto-Translate ON, and select English as the target output language. In Chrome with Built-in Translator API (or after downloading the optional local offline AI model), your speech translates on-device with no daily API quota.",
  },
  {
    question: "Why do Bengali letters stay crisp instead of breaking in the exported PDF?",
    answer:
      "Standard PDF text libraries often break complex Bengali conjuncts (যুক্তবর্ণ). LocalDesk renders each filled page onto a high-DPI HTML5 Canvas using Noto Sans Bengali before assembling the final PDF, guaranteeing accurate Bengali and English glyphs.",
  },
  {
    question: "Which browser works best for voice form filling?",
    answer:
      "Google Chrome and Microsoft Edge provide the best experience because they natively support the Web Speech API for Bengali and global languages. Firefox does not support Web Speech API, though you can still upload, type manually, and export forms there.",
  },
] as const;

export default function FormFillerPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6 sm:pt-8">
      {/* Compact App-Like Studio Header */}
      <header className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Voice Document &amp; Form Filler
          </h1>
          <p className="mt-0.5 text-xs text-foreground-muted sm:text-sm">
            Open PDF, Word (.docx), Excel (.xlsx / .csv), or scanned photos — click any cell, speak in Bangla or 100+ languages, and export locally.
          </p>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-success-border bg-success-soft px-3 py-1 text-xs font-semibold whitespace-nowrap text-success">
          <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
          Zero Server Upload
        </span>
      </header>

      <FormFillerWorkspace />

      <ToolSeoSection
        toolName="Voice PDF & Image Form Filler"
        toolPath="/form-filler"
        toolDescription="Click any blank area on a PDF or scanned form image, speak in Bengali or 100+ languages, optionally auto-translate on-device into English, and export a crisp filled PDF locally in your browser."
        steps={STEPS}
        highlights={HIGHLIGHTS}
        faqs={FAQS}
      />
    </div>
  );
}
