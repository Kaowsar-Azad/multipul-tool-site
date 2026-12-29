import { buildPageMetadata } from "@/config/site";
import { VoiceTypingWorkspace } from "@/components/tools/VoiceTypingWorkspace";
import { ToolSeoSection } from "@/components/seo/ToolSeoSection";

export const metadata = buildPageMetadata({
  title: "Free Bangla Voice Typing & Offline Translator",
  description:
    "Type in Bengali, English, Hindi, or Arabic on any laptop by voice, plus unlimited $0 on-device Bangla-to-English translation with zero daily limits.",
  path: "/voice-typing",
  keywords: [
    "bangla voice typing online",
    "voice to text online free",
    "bengali speech to text laptop",
    "speak bangla translate to english",
    "unlimited offline browser translator",
  ],
});

const STEPS = [
  {
    title: "Select Your Spoken Language",
    description:
      "Pick Bengali (Bangladesh / India), English, Hindi, Arabic, Urdu, or another global language — no keyboard layout installation required.",
  },
  {
    title: "Click Start & Speak Naturally",
    description:
      "Your words appear in real time with automatic local draft saving, quick Bangla/English punctuation buttons, and live word count.",
  },
  {
    title: "Translate On-Device & Copy",
    description:
      "Turn on the translator pane to convert spoken Bengali into English (or vice versa) directly in your browser with zero daily rate limits.",
  },
] as const;

const HIGHLIGHTS = [
  "100% free & unlimited voice dictation via the native browser Web Speech API",
  "Unlimited cross-language translation powered by Chrome Built-in AI + opt-in local WASM",
  "Built for laptop users who only have a physical English keyboard",
  "Quick one-tap punctuation bar including Bangla Dari (।), comma, question mark, and newline",
  "Automatic draft persistence in browser localStorage so accidental refreshes never lose notes",
  "One-click Copy to clipboard or export as UTF-8 .txt file",
] as const;

const FAQS = [
  {
    question: "Is there any daily word limit or usage quota?",
    answer:
      "No. Voice dictation uses your browser's built-in Web Speech API, and cross-language translation runs directly on your device via Chrome's Built-in Translator API or an optional cached WebAssembly model. There are no server API keys or paywalls.",
  },
  {
    question: "How can I speak in Bangla and get English text automatically?",
    answer:
      "Set Voice Input Language to Bengali (Bangladesh or India), keep Translate ON, and pick English as the target output language. Click Enable Chrome Pack (or Start Voice Typing) once to cache Chrome's small language pack, then every sentence translates locally.",
  },
  {
    question: "What if my browser does not have Chrome's built-in Translator API?",
    answer:
      "LocalDesk detects your browser automatically. If Chrome's on-device Translator API is unavailable, you will see an optional button to cache the open-source NLLB-200 model locally (~350–600 MB one-time download) inside a background Web Worker for unlimited offline translation.",
  },
  {
    question: "Why does voice typing not work in Firefox?",
    answer:
      "Mozilla Firefox currently disables the browser Web Speech API by default. For live microphone dictation, open LocalDesk in Google Chrome, Microsoft Edge, or Android Chrome.",
  },
] as const;

export default function VoiceTypingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6 sm:pt-8">
      {/* Compact App-Like Studio Header */}
      <header className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Voice Typing &amp; On-Device Translator
          </h1>
          <p className="mt-0.5 text-xs text-foreground-muted sm:text-sm">
            Dictate in Bengali or 100+ languages with unlimited $0 on-device translation.
          </p>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-success-border bg-success-soft px-3 py-1 text-xs font-semibold whitespace-nowrap text-success">
          <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
          Unlimited • Local AI
        </span>
      </header>

      <VoiceTypingWorkspace />

      <ToolSeoSection
        toolName="Voice Typing & On-Device Translator"
        toolPath="/voice-typing"
        toolDescription="Free browser-based voice-to-text notepad for Bengali and 100+ languages paired with unlimited on-device translation."
        steps={STEPS}
        highlights={HIGHLIGHTS}
        faqs={FAQS}
      />
    </div>
  );
}
