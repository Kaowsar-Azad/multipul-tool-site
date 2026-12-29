import type { Metadata } from "next";

export const SITE_NAME = "LocalDesk";
export const SITE_TAGLINE = "Private Browser Tools — Zero Upload";
export const SITE_DESCRIPTION =
  "Fill PDF forms by voice (Bangla to English), dictate with unlimited on-device translation, and send files phone-to-PC via P2P QR — zero server upload.";

const rawSiteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://localdesk.pages.dev").trim();
export const SITE_URL = rawSiteUrl.endsWith("/") ? rawSiteUrl.slice(0, -1) : rawSiteUrl;

export interface NavItem {
  label: string;
  shortLabel: string;
  href: string;
  description: string;
}

export const TOOL_NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Voice Form Filler",
    shortLabel: "Form Filler",
    href: "/form-filler",
    description: "Click any field on a PDF or image form, speak in Bangla or 100+ languages, translate on-device, and export.",
  },
  {
    label: "Voice Typing & Translate",
    shortLabel: "Voice Typing",
    href: "/voice-typing",
    description: "Free unlimited browser dictation in Bengali, English, and global languages with on-device translation.",
  },
  {
    label: "Mobile ↔ Laptop Transfer",
    shortLabel: "P2P Transfer",
    href: "/transfer",
    description: "Send text, links, photos, and files directly between phone and PC with a 6-digit code or QR — zero cloud storage.",
  },
] as const;

export interface SupportedLanguage {
  speechCode: string;
  isoCode: string;
  nllbCode: string;
  label: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = [
  { speechCode: "bn-BD", isoCode: "bn", nllbCode: "ben_Beng", label: "Bengali (Bangladesh)", nativeName: "বাংলা (বাংলাদেশ)" },
  { speechCode: "bn-IN", isoCode: "bn", nllbCode: "ben_Beng", label: "Bengali (India)", nativeName: "বাংলা (ভারত)" },
  { speechCode: "en-US", isoCode: "en", nllbCode: "eng_Latn", label: "English (US)", nativeName: "English (US)" },
  { speechCode: "en-GB", isoCode: "en", nllbCode: "eng_Latn", label: "English (UK)", nativeName: "English (UK)" },
  { speechCode: "hi-IN", isoCode: "hi", nllbCode: "hin_Deva", label: "Hindi", nativeName: "हिन्दी" },
  { speechCode: "ur-PK", isoCode: "ur", nllbCode: "urd_Arab", label: "Urdu", nativeName: "اردو" },
  { speechCode: "ar-SA", isoCode: "ar", nllbCode: "arb_Arab", label: "Arabic", nativeName: "العربية" },
  { speechCode: "es-ES", isoCode: "es", nllbCode: "spa_Latn", label: "Spanish", nativeName: "Español" },
  { speechCode: "fr-FR", isoCode: "fr", nllbCode: "fra_Latn", label: "French", nativeName: "Français" },
  { speechCode: "de-DE", isoCode: "de", nllbCode: "deu_Latn", label: "German", nativeName: "Deutsch" },
  { speechCode: "pt-BR", isoCode: "pt", nllbCode: "por_Latn", label: "Portuguese", nativeName: "Português" },
  { speechCode: "id-ID", isoCode: "id", nllbCode: "ind_Latn", label: "Indonesian", nativeName: "Bahasa Indonesia" },
  { speechCode: "ja-JP", isoCode: "ja", nllbCode: "jpn_Jpan", label: "Japanese", nativeName: "日本語" },
  { speechCode: "zh-CN", isoCode: "zh", nllbCode: "zho_Hans", label: "Chinese (Simplified)", nativeName: "简体中文" },
] as const;

export const TARGET_TRANSLATION_LANGUAGES: readonly {
  isoCode: string;
  nllbCode: string;
  label: string;
}[] = [
  { isoCode: "en", nllbCode: "eng_Latn", label: "English" },
  { isoCode: "bn", nllbCode: "ben_Beng", label: "Bengali (বাংলা)" },
  { isoCode: "hi", nllbCode: "hin_Deva", label: "Hindi (हिन्दी)" },
  { isoCode: "ar", nllbCode: "arb_Arab", label: "Arabic (العربية)" },
  { isoCode: "ur", nllbCode: "urd_Arab", label: "Urdu (اردو)" },
  { isoCode: "es", nllbCode: "spa_Latn", label: "Spanish (Español)" },
  { isoCode: "fr", nllbCode: "fra_Latn", label: "French (Français)" },
  { isoCode: "de", nllbCode: "deu_Latn", label: "German (Deutsch)" },
  { isoCode: "pt", nllbCode: "por_Latn", label: "Portuguese (Português)" },
  { isoCode: "id", nllbCode: "ind_Latn", label: "Indonesian" },
  { isoCode: "ja", nllbCode: "jpn_Jpan", label: "Japanese (日本語)" },
  { isoCode: "zh", nllbCode: "zho_Hans", label: "Chinese (简体中文)" },
] as const;

export function getLanguageBySpeechCode(code: string): SupportedLanguage {
  return (
    SUPPORTED_LANGUAGES.find((lang) => lang.speechCode === code) ??
    SUPPORTED_LANGUAGES[0]!
  );
}

export function getNllbCodeForIso(isoCode: string): string {
  return (
    TARGET_TRANSLATION_LANGUAGES.find((lang) => lang.isoCode === isoCode)?.nllbCode ??
    "eng_Latn"
  );
}

interface PageMetaInput {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords,
}: PageMetaInput): Metadata {
  const normalizedPath = path === "/" ? "" : path;
  const canonicalUrl = `${SITE_URL}${normalizedPath || "/"}`;

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title,
      description,
      url: canonicalUrl,
      images: [
        {
          url: `${SITE_URL}/og-cover.png`,
          width: 1200,
          height: 630,
          alt: `${SITE_NAME} — ${title}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${SITE_URL}/og-cover.png`],
    },
  };
}
