import { buildPageMetadata } from "@/config/site";
import { TransferWorkspace } from "@/components/tools/TransferWorkspace";
import { ToolSeoSection } from "@/components/seo/ToolSeoSection";

export const metadata = buildPageMetadata({
  title: "Mobile to Laptop File & Text Transfer via QR (P2P)",
  description:
    "Send links, text notes, photos, and PDFs directly between phone and laptop using a 6-digit code or QR scan. No login, no app, zero cloud storage.",
  path: "/transfer",
  keywords: [
    "mobile to laptop file transfer browser",
    "send text phone to pc without login",
    "qr code file transfer online free",
    "webrtc p2p file sharing",
    "online clipboard phone to laptop",
  ],
});

const STEPS = [
  {
    title: "Open on Your Laptop (Get Code & QR)",
    description:
      "LocalDesk instantly creates a private 6-digit pairing code and scannable QR code — no account or email required.",
  },
  {
    title: "Scan QR or Enter Code on Phone",
    description:
      "Point your phone camera at the QR code (or type the 6 digits in /transfer) to establish a direct encrypted WebRTC link.",
  },
  {
    title: "Send Text, Links & Files Both Ways",
    description:
      "Paste urgent links/messages for 1-click copy, or drop photos and PDFs to stream them straight to the other device with zero cloud storage.",
  },
] as const;

const HIGHLIGHTS = [
  "True peer-to-peer WebRTC DataChannel — files never touch cloud storage",
  "Works across different devices (Android, iPhone, Windows, Mac, Linux) with just a browser",
  "Instant bidirectional text & URL clipboard with 1-click Copy and Open",
  "64 KB chunked binary transfer with backpressure control and live progress bars",
  "One-tap QR pairing automatically fills the 6-digit room code on mobile",
  "Zero login, zero account tracking, zero file-retention footprint",
] as const;

const FAQS = [
  {
    question: "Are my photos or files stored on your server?",
    answer:
      "No. Only the initial connection handshake (signaling) uses a lightweight PeerJS broker to help your two devices find each other. Once paired, all text messages and file chunks travel directly peer-to-peer via WebRTC encryption.",
  },
  {
    question: "Do both devices need to stay open during the transfer?",
    answer:
      "Yes. Because files are streamed directly between your phone and laptop rather than uploaded to a cloud server, both tabs need to remain open until the progress bar reaches 100%.",
  },
  {
    question: "Why might a direct connection fail on certain office or mobile networks?",
    answer:
      "Most home Wi-Fi and 4G/5G networks connect cleanly using STUN. However, roughly 10–15% of strict corporate firewalls or symmetric carrier-grade NAT mobile networks block direct WebRTC peer connections. Switching both devices to the same Wi-Fi usually resolves this immediately.",
  },
  {
    question: "Is there any file size limit?",
    answer:
      "There is no server-enforced cap because no server stores your files. Practical limits depend only on your browser's available RAM when assembling received files (typically smooth up to several hundred megabytes on laptops).",
  },
] as const;

export default function TransferPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6 sm:pt-8">
      {/* Compact App-Like Studio Header */}
      <header className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Mobile ↔ Laptop Quick Transfer
          </h1>
          <p className="mt-0.5 text-xs text-foreground-muted sm:text-sm">
            Direct WebRTC sharing for text, links, photos, and PDFs — no login, zero cloud storage.
          </p>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-success-border bg-success-soft px-3 py-1 text-xs font-semibold whitespace-nowrap text-success">
          <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
          Encrypted P2P
        </span>
      </header>

      <TransferWorkspace />

      <ToolSeoSection
        toolName="Mobile ↔ Laptop Quick Transfer"
        toolPath="/transfer"
        toolDescription="Direct browser-to-browser WebRTC P2P file and text transfer between mobile phone and laptop using a 6-digit code or QR."
        steps={STEPS}
        highlights={HIGHLIGHTS}
        faqs={FAQS}
      />
    </div>
  );
}
