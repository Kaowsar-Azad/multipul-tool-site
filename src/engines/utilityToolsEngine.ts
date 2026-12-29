export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
}

export interface PasswordResult {
  password: string;
  entropyBits: number;
  strengthLabel: "Weak" | "Fair" | "Strong" | "Very Strong";
  poolSize: number;
}

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.<>?";
const AMBIGUOUS = /[0Ool1I]/g;

function secureRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  const maxValid = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  while (true) {
    crypto.getRandomValues(buf);
    const val = buf[0] ?? 0;
    if (val < maxValid) return val % maxExclusive;
  }
}

export function generateSecurePassword(options: PasswordOptions): PasswordResult {
  const clean = (s: string) => (options.excludeAmbiguous ? s.replace(AMBIGUOUS, "") : s);
  const pools: string[] = [];
  if (options.uppercase) pools.push(clean(UPPER));
  if (options.lowercase) pools.push(clean(LOWER));
  if (options.numbers) pools.push(clean(DIGITS));
  if (options.symbols) pools.push(SYMBOLS);

  if (pools.length === 0) {
    pools.push(clean(LOWER));
  }

  const combined = pools.join("");
  const safeLen = Math.min(64, Math.max(8, Math.round(options.length)));
  const chars: string[] = [];

  // Guarantee at least one character from each enabled class
  for (const pool of pools) {
    if (chars.length < safeLen && pool.length > 0) {
      chars.push(pool[secureRandomInt(pool.length)] ?? "");
    }
  }

  while (chars.length < safeLen) {
    chars.push(combined[secureRandomInt(combined.length)] ?? "");
  }

  // Unbiased Fisher-Yates shuffle using Web Crypto
  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    const tmp = chars[i] ?? "";
    chars[i] = chars[j] ?? "";
    chars[j] = tmp;
  }

  const poolSize = combined.length;
  const entropyBits = Math.round(safeLen * Math.log2(Math.max(2, poolSize)));
  let strengthLabel: PasswordResult["strengthLabel"] = "Weak";
  if (entropyBits >= 90) strengthLabel = "Very Strong";
  else if (entropyBits >= 65) strengthLabel = "Strong";
  else if (entropyBits >= 45) strengthLabel = "Fair";

  return {
    password: chars.join(""),
    entropyBits,
    strengthLabel,
    poolSize,
  };
}

export interface KeywordFrequency {
  word: string;
  count: number;
  densityPct: number;
}

export interface TextStats {
  words: number;
  charsWithSpaces: number;
  charsWithoutSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  readingTimeSec: number;
  speakingTimeSec: number;
  topKeywords: KeywordFrequency[];
}

const STOP_WORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "are", "was", "were",
  "have", "has", "had", "not", "but", "you", "your", "can", "will", "into",
  "our", "their", "they", "them", "been", "being", "about", "which", "when",
  "what", "where", "there", "than", "then", "also", "just", "more", "some",
  "এবং", "কিন্তু", "তবে", "থেকে", "করে", "করা", "হবে", "হয়েছে", "হয়েছে",
  "জন্য", "এই", "সেই", "একটি", "তার", "তাদের", "আমরা", "আপনি", "যদি", "নিয়ে",
]);

export function analyzeTextStats(raw: string): TextStats {
  const trimmed = raw.trim();
  const charsWithSpaces = raw.length;
  const charsWithoutSpaces = raw.replace(/\s/g, "").length;

  if (!trimmed) {
    return {
      words: 0,
      charsWithSpaces: 0,
      charsWithoutSpaces: 0,
      sentences: 0,
      paragraphs: 0,
      lines: 0,
      readingTimeSec: 0,
      speakingTimeSec: 0,
      topKeywords: [],
    };
  }

  // Unicode-aware tokenizer supporting Bengali combining marks (\p{M}) + Latin/global scripts
  const wordMatches = trimmed.match(/[\p{L}\p{M}\p{N}]+(?:['’\-][\p{L}\p{M}\p{N}]+)*/gu) ?? [];
  const words = wordMatches.length;

  // Recognizes English punctuation (. ! ?) as well as Bengali Dari (।) & Double Dari (॥)
  const sentenceChunks = trimmed
    .split(/[.!?।\u0964\u0965]+(?:\s+|$)/u)
    .map((s) => s.trim())
    .filter(Boolean);
  const sentences = Math.max(words > 0 ? 1 : 0, sentenceChunks.length);

  const paragraphs = trimmed
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean).length;

  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0).length;

  const readingTimeSec = words > 0 ? Math.max(1, Math.round((words / 200) * 60)) : 0;
  const speakingTimeSec = words > 0 ? Math.max(1, Math.round((words / 130) * 60)) : 0;

  const freq = new Map<string, number>();
  for (const token of wordMatches) {
    const lower = token.toLowerCase();
    if (lower.length < 3 || /^\d+$/.test(lower) || STOP_WORDS.has(lower)) continue;
    freq.set(lower, (freq.get(lower) ?? 0) + 1);
  }

  const topKeywords: KeywordFrequency[] = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([word, count]) => ({
      word,
      count,
      densityPct: words > 0 ? Number(((count / words) * 100).toFixed(1)) : 0,
    }));

  return {
    words,
    charsWithSpaces,
    charsWithoutSpaces,
    sentences,
    paragraphs,
    lines,
    readingTimeSec,
    speakingTimeSec,
    topKeywords,
  };
}

export function formatDuration(seconds: number): string {
  if (seconds <= 0) return "0 sec";
  if (seconds < 60) return `${seconds} sec`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem > 0 ? `${mins} min ${rem} sec` : `${mins} min`;
}

export type QrMode = "url" | "text" | "wifi" | "phone" | "email";
export type QrErrorLevel = "L" | "M" | "Q" | "H";

export interface QrPayloadFields {
  mode: QrMode;
  url: string;
  text: string;
  wifiSsid: string;
  wifiPassword: string;
  wifiSecurity: "WPA" | "WEP" | "nopass";
  wifiHidden: boolean;
  phone: string;
  emailTo: string;
  emailSubject: string;
  emailBody: string;
}

function escapeWifiField(v: string): string {
  return v.replace(/([\\;,:"])/g, "\\$1");
}

export function buildQrPayload(fields: QrPayloadFields): string {
  switch (fields.mode) {
    case "url": {
      const val = fields.url.trim();
      if (!val) return "";
      return /^https?:\/\//i.test(val) ? val : `https://${val}`;
    }
    case "text":
      return fields.text.trim();
    case "wifi": {
      const ssid = fields.wifiSsid.trim();
      if (!ssid) return "";
      const sec = fields.wifiSecurity;
      const pwd = sec === "nopass" ? "" : escapeWifiField(fields.wifiPassword);
      return `WIFI:T:${sec};S:${escapeWifiField(ssid)};P:${pwd};H:${fields.wifiHidden ? "true" : "false"};;`;
    }
    case "phone": {
      const phone = fields.phone.trim();
      return phone ? `tel:${phone}` : "";
    }
    case "email": {
      const to = fields.emailTo.trim();
      if (!to) return "";
      const params = new URLSearchParams();
      if (fields.emailSubject.trim()) params.set("subject", fields.emailSubject.trim());
      if (fields.emailBody.trim()) params.set("body", fields.emailBody.trim());
      const qs = params.toString();
      return qs ? `mailto:${to}?${qs}` : `mailto:${to}`;
    }
  }
}

export async function generateQrOutputs(
  payload: string,
  options: {
    darkColor: string;
    lightColor: string;
    errorCorrectionLevel: QrErrorLevel;
    margin: number;
  }
): Promise<{ pngDataUrl: string; svgString: string }> {
  const QRCode = await import("qrcode");
  const common = {
    errorCorrectionLevel: options.errorCorrectionLevel,
    margin: options.margin,
    color: {
      dark: options.darkColor,
      light: options.lightColor,
    },
  };

  const [pngDataUrl, svgString] = await Promise.all([
    QRCode.toDataURL(payload, { ...common, width: 1024 }),
    QRCode.toString(payload, { ...common, type: "svg", width: 512 }),
  ]);

  return { pngDataUrl, svgString };
}
