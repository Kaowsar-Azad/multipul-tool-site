import Link from "next/link";
import { Check, Minus, AlertTriangle } from "lucide-react";
import { SITE_NAME, SITE_URL, buildPageMetadata } from "@/config/site";
import { JsonLd } from "@/components/seo/JsonLd";

export const metadata = buildPageMetadata({
  title: "About & Browser Compatibility Guide",
  description: `Learn how ${SITE_NAME} runs free browser tools with zero server cost and check exact compatibility across Chrome, Edge, Android, Safari, and Firefox.`,
  path: "/about",
});

const ABOUT_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "AboutPage",
      name: `About ${SITE_NAME}`,
      url: `${SITE_URL}/about`,
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "About", item: `${SITE_URL}/about` },
      ],
    },
  ],
};

const COMPAT_ROWS = [
  {
    browser: "Google Chrome (Desktop)",
    voice: "Full (100+ langs incl. Bangla)",
    translate: "Instant Chrome Built-in AI / WASM",
    pdf: "Full",
    p2p: "Full",
  },
  {
    browser: "Microsoft Edge (Desktop)",
    voice: "Full (100+ langs incl. Bangla)",
    translate: "Opt-in Local WASM Model",
    pdf: "Full",
    p2p: "Full",
  },
  {
    browser: "Android Chrome",
    voice: "Full (Bangla & Global)",
    translate: "Opt-in Local WASM Model",
    pdf: "Full",
    p2p: "Full (1-tap QR)",
  },
  {
    browser: "Safari (macOS / iOS)",
    voice: "Partial (limited Bengali)",
    translate: "Opt-in Local WASM Model",
    pdf: "Full",
    p2p: "Full",
  },
  {
    browser: "Mozilla Firefox",
    voice: "Manual Typing (No Web Speech)",
    translate: "Opt-in Local WASM Model",
    pdf: "Full",
    p2p: "Full",
  },
] as const;

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <JsonLd data={ABOUT_SCHEMA} />

      <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        About {SITE_NAME} &amp; Browser Compatibility
      </h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-foreground-secondary">
        {SITE_NAME} combines three practical everyday tools—Voice PDF/Image Form
        Filling, Voice Typing + On-Device Translation, and Mobile-to-Laptop P2P
        Transfer—built to run cleanly in your browser with zero paywalls and zero
        server file uploads.
      </p>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-foreground">
          Honest Browser Compatibility Matrix
        </h2>
        <p className="mt-1.5 text-sm text-foreground-secondary">
          Because everything runs natively inside your browser rather than paid
          cloud APIs, voice and translation capabilities depend on your browser:
        </p>

        <div className="studio-card mt-4 overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wider text-foreground-muted">
                <th className="px-4 py-3">Browser</th>
                <th className="px-4 py-3">Voice Dictation</th>
                <th className="px-4 py-3">On-Device Translate</th>
                <th className="px-4 py-3">PDF Form Export</th>
                <th className="px-4 py-3">P2P Transfer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {COMPAT_ROWS.map((row) => (
                <tr key={row.browser} className="text-foreground-secondary">
                  <td className="px-4 py-3 font-semibold text-foreground">
                    {row.browser}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5">
                      {row.voice.startsWith("Full") ? (
                        <Check className="h-4 w-4 text-success" aria-hidden="true" />
                      ) : row.voice.startsWith("Partial") ? (
                        <AlertTriangle className="h-4 w-4 text-warning" aria-hidden="true" />
                      ) : (
                        <Minus className="h-4 w-4 text-foreground-muted" aria-hidden="true" />
                      )}
                      {row.voice}
                    </span>
                  </td>
                  <td className="px-4 py-3">{row.translate}</td>
                  <td className="px-4 py-3 font-medium text-success">{row.pdf}</td>
                  <td className="px-4 py-3 font-medium text-success">{row.p2p}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-10 flex flex-wrap gap-4 text-sm font-semibold">
        <Link href="/form-filler" className="text-accent hover:underline">
          Open Voice Form Filler →
        </Link>
        <Link href="/voice-typing" className="text-accent hover:underline">
          Open Voice Typing →
        </Link>
        <Link href="/transfer" className="text-accent hover:underline">
          Open P2P Transfer →
        </Link>
      </div>
    </article>
  );
}
