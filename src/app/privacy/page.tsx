import Link from "next/link";
import { SITE_NAME, SITE_URL, buildPageMetadata } from "@/config/site";
import { PrivacyBadge } from "@/components/ui/PrivacyBadge";
import { JsonLd } from "@/components/seo/JsonLd";

export const metadata = buildPageMetadata({
  title: "Privacy & Architecture Disclosure",
  description: `Transparent technical breakdown of how ${SITE_NAME} processes PDF forms, voice dictation, on-device translation, and P2P transfers without storing your files.`,
  path: "/privacy",
});

const PRIVACY_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      name: `Privacy & Architecture Disclosure — ${SITE_NAME}`,
      url: `${SITE_URL}/privacy`,
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Privacy", item: `${SITE_URL}/privacy` },
      ],
    },
  ],
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <JsonLd data={PRIVACY_SCHEMA} />
      <PrivacyBadge label="Transparent Architecture Disclosure" />

      <h1 className="mt-5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Privacy Policy &amp; Technical Truth
      </h1>
      <p className="mt-3 text-base leading-relaxed text-foreground-secondary">
        {SITE_NAME} is engineered as a static, client-side web application. We do
        not run a file-upload backend, user account database, or cloud storage
        bucket. Below is an honest, exact breakdown of what happens on your device
        versus what relies on browser-provided services.
      </p>

      <div className="mt-8 space-y-6">
        <section className="studio-card rounded-2xl p-6">
          <h2 className="text-lg font-bold text-foreground">
            1. Voice PDF &amp; Image Form Filler (/form-filler)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-foreground-secondary">
            Every PDF or image you select is read locally via the browser File API,
            rendered onto an HTML5 Canvas using a local PDF.js worker, and exported
            back to PDF/PNG entirely in memory. Your documents are never transmitted
            to {SITE_NAME} or any third-party storage server.
          </p>
        </section>

        <section className="studio-card rounded-2xl p-6">
          <h2 className="text-lg font-bold text-foreground">
            2. Voice Recognition (Web Speech API)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-foreground-secondary">
            {SITE_NAME} does not record or store your voice audio. However, for full
            transparency: when you use live dictation via the browser{" "}
            <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-xs">
              Web Speech API
            </code>{" "}
            in Google Chrome or Microsoft Edge, your browser vendor processes the
            speech stream according to your browser&apos;s own privacy policy in
            order to return recognized text.
          </p>
        </section>

        <section className="studio-card rounded-2xl p-6">
          <h2 className="text-lg font-bold text-foreground">
            3. On-Device Cross-Language Translation
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-foreground-secondary">
            Translation uses Chrome&apos;s Built-in Translator API (on-device) or an
            optional open-source NLLB-200 WebAssembly model downloaded once from
            Hugging Face CDN and cached inside your browser. Translated text is
            never sent to any {SITE_NAME} server.
          </p>
        </section>

        <section className="studio-card rounded-2xl p-6">
          <h2 className="text-lg font-bold text-foreground">
            4. Mobile ↔ Laptop P2P Transfer (/transfer)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-foreground-secondary">
            Device pairing uses a lightweight WebRTC signaling handshake (PeerJS
            broker + public STUN servers) solely to exchange network connection
            coordinates. Once paired, all text snippets and file chunks travel
            directly peer-to-peer over DTLS-encrypted WebRTC DataChannels and are
            never stored on any server.
          </p>
        </section>

        <section className="studio-card rounded-2xl p-6">
          <h2 className="text-lg font-bold text-foreground">
            5. Local Storage
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-foreground-secondary">
            We store only two items in your browser&apos;s{" "}
            <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-xs">
              localStorage
            </code>
            : your Light/Dark theme preference and your Voice Typing draft notepad so
            you don&apos;t lose work on accidental refresh. Clearing browser site
            data removes both immediately.
          </p>
        </section>
      </div>

      <div className="mt-8">
        <Link
          href="/"
          className="text-sm font-semibold text-accent hover:underline"
        >
          ← Back to {SITE_NAME} Home
        </Link>
      </div>
    </article>
  );
}
