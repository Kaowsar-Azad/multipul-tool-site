import Link from "next/link";
import {
  ArrowRight,
  ArrowLeftRight,
  Check,
  FileText,
  Globe2,
  Infinity as InfinityIcon,
  Languages,
  Mic,
  QrCode,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  buildPageMetadata,
} from "@/config/site";
import { JsonLd } from "@/components/seo/JsonLd";

export const metadata = buildPageMetadata({
  title: `${SITE_NAME} — Voice Form Filler, Voice Typing & P2P Transfer`,
  description: SITE_DESCRIPTION,
  path: "/",
  keywords: [
    "voice pdf form filler",
    "bangla voice typing online",
    "fill pdf form by voice",
    "mobile to laptop file transfer",
    "offline browser translator bangla to english",
    "private browser tools",
  ],
});

const HOME_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: `${SITE_NAME} Browser Utilities`,
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Voice PDF & Image Form Filler",
      url: `${SITE_URL}/form-filler`,
      description:
        "Click any field on a PDF or scanned form image, speak in Bengali or 100+ languages, auto-translate on-device, and download a clean PDF.",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Voice Typing & On-Device Translator",
      url: `${SITE_URL}/voice-typing`,
      description:
        "Free unlimited browser dictation in Bengali and 100+ languages paired with unlimited on-device translation.",
    },
    {
      "@type": "ListItem",
      position: 3,
      name: "Mobile to Laptop Quick Transfer",
      url: `${SITE_URL}/transfer`,
      description:
        "Direct peer-to-peer WebRTC file and text transfer between phone and laptop using a 6-digit code or QR.",
    },
  ],
};

const WAVE_HEIGHTS = [10, 20, 14, 24, 16, 22, 12, 18, 10];

export default function HomePage() {
  return (
    <div className="hero-ambient">
      <JsonLd data={HOME_SCHEMA} />

      {/* Editorial Hero + Product Preview Window */}
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-10 sm:px-6 sm:pt-16">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/90 px-3.5 py-1.5 text-xs font-semibold text-foreground-secondary shadow-xs backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
            <span>100% Browser-Only</span>
            <span className="text-border-strong">•</span>
            <span className="text-foreground-muted">Zero Uploads &amp; Unlimited</span>
          </div>

          <h1 className="mt-6 text-4xl font-bold tracking-[-0.035em] text-foreground sm:text-5xl lg:text-[56px] lg:leading-[1.08]">
            Speak to fill PDF forms, dictate in Bangla &amp;{" "}
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-indigo-400">
              share files instantly.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-foreground-muted sm:text-[17px]">
            Three quiet, fast browser tools built for everyday laptop and phone
            friction. No accounts, no API limits, and your private documents never
            leave your device.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/form-filler"
              className="btn-accent-glow inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-white transition-all hover:bg-accent-hover"
            >
              <Sparkles className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Open Voice Form Filler</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </Link>

            <Link
              href="/voice-typing"
              className="studio-card inline-flex min-h-[48px] items-center gap-2 rounded-xl px-5 text-sm font-semibold text-foreground transition-colors hover:bg-surface-subtle"
            >
              <Mic className="h-4 w-4 text-accent" strokeWidth={2} aria-hidden="true" />
              <span>Voice Typing</span>
            </Link>

            <Link
              href="/transfer"
              className="studio-card inline-flex min-h-[48px] items-center gap-2 rounded-xl px-5 text-sm font-semibold text-foreground transition-colors hover:bg-surface-subtle"
            >
              <ArrowLeftRight className="h-4 w-4 text-accent" strokeWidth={2} aria-hidden="true" />
              <span>P2P Transfer</span>
            </Link>
          </div>
        </div>

        {/* Visual Product Showcase Window (Apple / Linear Style) */}
        <div className="studio-elevated mx-auto mt-12 max-w-4xl overflow-hidden rounded-2xl">
          {/* Window Chrome Bar */}
          <div className="flex items-center justify-between border-b border-border bg-surface-subtle/70 px-4 py-2.5">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
              <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
              <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
            </div>
            <span className="rounded-md border border-border bg-surface px-2.5 py-0.5 font-mono text-[11px] font-medium text-foreground-muted">
              localdesk / form-filler — on-device workspace
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-success">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              <span className="hidden sm:inline">Private</span>
            </span>
          </div>

          {/* Interactive Workflow Preview Body */}
          <div className="dot-surface grid gap-5 p-5 sm:p-7 md:grid-cols-12 md:items-center">
            {/* Step A: Voice Input Card */}
            <div className="studio-card rounded-xl p-4 md:col-span-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                  <Mic className="h-3 w-3" aria-hidden="true" />
                  Speak Bengali (BD)
                </span>
                <div className="flex h-6 items-center gap-0.5" aria-hidden="true">
                  {WAVE_HEIGHTS.map((h, i) => (
                    <span
                      key={i}
                      className="w-0.5 rounded-full bg-accent/70"
                      style={{ height: `${h}px` }}
                    />
                  ))}
                </div>
              </div>
              <p className="mt-3.5 text-sm font-medium leading-relaxed text-foreground">
                “আমার নাম মো. করিম উদ্দিন, ধানমন্ডি, ঢাকা”
              </p>
              <div className="mt-3 flex items-center gap-2 text-[11px] text-foreground-muted">
                <Languages className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Chrome On-Device AI • $0 • Unlimited</span>
              </div>
            </div>

            {/* Bridge Arrow */}
            <div className="flex items-center justify-center md:col-span-2">
              <div className="flex h-9 w-9 rotate-90 items-center justify-center rounded-full border border-accent-soft-border bg-accent-soft text-accent md:rotate-0">
                <ArrowRight className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
              </div>
            </div>

            {/* Step B: Filled PDF Form Preview */}
            <div className="studio-card rounded-xl p-4 md:col-span-5">
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-foreground-muted">
                  Application Form.pdf
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">
                  <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                  Print-Ready
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-foreground-muted">
                    Applicant Name
                  </span>
                  <div className="mt-1 rounded-lg border-2 border-accent bg-accent-soft/60 px-2.5 py-1.5 text-xs font-semibold text-foreground">
                    Md. Karim Uddin
                  </div>
                </div>
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-foreground-muted">
                    Present Address
                  </span>
                  <div className="mt-1 rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-foreground-secondary">
                    Dhanmondi, Dhaka
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric Modern SaaS Bento Grid */}
      <section aria-labelledby="bento-heading" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-accent">
              Workspace Suite
            </p>
            <h2
              id="bento-heading"
              className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              Three focused tools, designed like native apps.
            </h2>
          </div>
          <Link
            href="/about"
            className="text-xs font-semibold text-foreground-muted hover:text-foreground"
          >
            Browser compatibility matrix →
          </Link>
        </div>

        <div className="mt-7 grid gap-5 lg:grid-cols-12">
          {/* Primary Large Bento Card (Col 7) */}
          <article className="bento-card flex flex-col justify-between rounded-2xl p-6 sm:p-7 lg:col-span-7">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
                  <FileText className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="rounded-full border border-accent-soft-border bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
                  Flagship Tool
                </span>
              </div>

              <h3 className="mt-5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Voice PDF &amp; Image Form Filler
              </h3>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-foreground-muted">
                Open any PDF or photographed paper form, click directly onto a blank
                field, speak in Bengali or 100+ languages, translate to English on-device,
                and export a high-DPI PDF with unbroken Bengali glyphs.
              </p>

              {/* Inline Micro-Visual */}
              <div className="mt-6 rounded-xl border border-border bg-surface-subtle/70 p-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-border bg-surface p-3">
                    <p className="font-mono text-[10px] font-semibold text-accent">01. CLICK</p>
                    <p className="mt-1 text-xs font-semibold text-foreground">Place box anywhere</p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface p-3">
                    <p className="font-mono text-[10px] font-semibold text-accent">02. SPEAK</p>
                    <p className="mt-1 text-xs font-semibold text-foreground">Bangla → EN or BN</p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface p-3">
                    <p className="font-mono text-[10px] font-semibold text-success">03. EXPORT</p>
                    <p className="mt-1 text-xs font-semibold text-foreground">Crisp local PDF</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap gap-2 text-xs font-medium text-foreground-muted">
                <span className="rounded-md bg-surface-subtle px-2.5 py-1">PDF + JPG/PNG</span>
                <span className="rounded-md bg-surface-subtle px-2.5 py-1">Sample Form Included</span>
              </div>
              <Link
                href="/form-filler"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary transition-opacity hover:opacity-90"
              >
                <span>Launch Form Filler</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* Right Column: Two Stacked Bento Cards (Col 5) */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            {/* Voice Typing Card */}
            <article className="bento-card flex flex-1 flex-col justify-between rounded-2xl p-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <Mic className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold text-foreground-secondary">
                    Unlimited • $0
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-bold tracking-tight text-foreground">
                  Voice Typing &amp; Translator
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-foreground-muted">
                  Type Bengali or global languages on an English laptop keyboard with
                  continuous dictation, punctuation chips, and unlimited on-device translation.
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                <span className="font-mono text-xs font-medium text-foreground-muted">
                  বাংলা → English
                </span>
                <Link
                  href="/voice-typing"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
                >
                  <span>Start dictating</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </article>

            {/* P2P Transfer Card */}
            <article className="bento-card flex flex-1 flex-col justify-between rounded-2xl p-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-success-soft text-success">
                    <ArrowLeftRight className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground-secondary">
                    <QrCode className="h-3 w-3" aria-hidden="true" />
                    6-Digit P2P
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-bold tracking-tight text-foreground">
                  Mobile ↔ Laptop Transfer
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-foreground-muted">
                  Scan a QR code to send urgent links, notes, photos, or PDFs directly
                  between phone and PC via WebRTC — zero cloud storage or login.
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                <span className="rounded-md bg-surface-subtle px-2 py-0.5 font-mono text-xs font-bold tracking-widest text-foreground">
                  853 645
                </span>
                <Link
                  href="/transfer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
                >
                  <span>Open transfer</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Clean Minimal Architectural Trust Strip */}
      <section aria-labelledby="pillars-heading" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h2 id="pillars-heading" className="sr-only">
          Privacy and zero-quota guarantees
        </h2>
        <div className="grid gap-6 border-t border-border pt-10 sm:grid-cols-3">
          <div className="flex items-start gap-3.5">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-success shadow-xs">
              <ShieldCheck className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-foreground">Zero Server Uploads</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-foreground-muted">
                PDFs, ID scans, and form fills stay inside browser memory from start to download.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-accent shadow-xs">
              <InfinityIcon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-foreground">On-Device AI, No Quotas</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-foreground-muted">
                Chrome Built-in Translator API with an opt-in local WebAssembly fallback.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-foreground shadow-xs">
              <Globe2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-foreground">Built for Bangla &amp; Global</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-foreground-muted">
                Crisp Noto Sans Bengali ligatures in both live preview and exported PDF files.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
