import { getNllbCodeForIso } from "@/config/site";

export type TranslationEngineKind =
  | "same-language"
  | "chrome-ready"
  | "chrome-downloadable"
  | "wasm-ready"
  | "wasm-opt-in";

export interface TranslationCapability {
  kind: TranslationEngineKind;
  label: string;
  detail: string;
  needsOptInDownload: boolean;
  needsChromeActivation: boolean;
}

export interface TranslationProgress {
  percent: number;
  message: string;
}

interface ChromeTranslatorInstance {
  translate(input: string): Promise<string>;
  destroy?: () => void;
}

interface ChromeTranslatorMonitor extends EventTarget {
  addEventListener(
    type: "downloadprogress",
    listener: (event: Event & { loaded?: number; total?: number }) => void
  ): void;
}

interface ChromeTranslatorStatic {
  availability(options: {
    sourceLanguage: string;
    targetLanguage: string;
  }): Promise<
    | "available"
    | "readily"
    | "downloadable"
    | "after-download"
    | "downloading"
    | "unavailable"
    | "no"
  >;
  create(options: {
    sourceLanguage: string;
    targetLanguage: string;
    monitor?: (monitor: ChromeTranslatorMonitor) => void;
  }): Promise<ChromeTranslatorInstance>;
}

interface WindowWithChromeTranslator extends Window {
  Translator?: ChromeTranslatorStatic;
}

const chromeTranslatorCache = new Map<string, ChromeTranslatorInstance>();
const chromeInFlightCreates = new Map<string, Promise<ChromeTranslatorInstance>>();
const phraseCache = new Map<string, string>();
const MAX_PHRASE_CACHE = 400;

let wasmWorker: Worker | null = null;
let wasmReady = false;
let wasmReqId = 0;

interface PendingWorkerJob {
  resolve: (text: string) => void;
  reject: (err: Error) => void;
}

const pendingWorkerJobs = new Map<number, PendingWorkerJob>();

function getChromeTranslatorApi(): ChromeTranslatorStatic | null {
  if (typeof window === "undefined") return null;
  const api = (window as WindowWithChromeTranslator).Translator;
  if (api && typeof api.availability === "function" && typeof api.create === "function") {
    return api;
  }
  return null;
}

export async function detectTranslationCapability(
  sourceIso: string,
  targetIso: string
): Promise<TranslationCapability> {
  if (sourceIso === targetIso) {
    return {
      kind: "same-language",
      label: "Same Language (No Translation Needed)",
      detail: "Output matches your spoken language.",
      needsOptInDownload: false,
      needsChromeActivation: false,
    };
  }

  const key = `${sourceIso}->${targetIso}`;
  if (chromeTranslatorCache.has(key)) {
    return {
      kind: "chrome-ready",
      label: "Chrome On-Device AI (Instant • Unlimited)",
      detail: "Translates directly inside Chrome with $0 cost and zero rate limits.",
      needsOptInDownload: false,
      needsChromeActivation: false,
    };
  }

  const chromeApi = getChromeTranslatorApi();
  if (chromeApi) {
    try {
      const avail = await chromeApi.availability({
        sourceLanguage: sourceIso,
        targetLanguage: targetIso,
      });
      if (avail === "available" || avail === "readily") {
        return {
          kind: "chrome-ready",
          label: "Chrome On-Device AI (Instant • Unlimited)",
          detail: "Translates directly inside Chrome with $0 cost and zero rate limits.",
          needsOptInDownload: false,
          needsChromeActivation: false,
        };
      }
      if (avail === "downloadable" || avail === "after-download" || avail === "downloading") {
        return {
          kind: "chrome-downloadable",
          label: "Chrome On-Device AI (1-Click Small Language Pack)",
          detail:
            "Chrome requires one button click to download the tiny offline language pack — unlimited forever after.",
          needsOptInDownload: false,
          needsChromeActivation: true,
        };
      }
    } catch {
      // Fall through to local WASM worker option
    }
  }

  if (wasmReady) {
    return {
      kind: "wasm-ready",
      label: "Local Browser AI Ready (Unlimited)",
      detail: "Offline NLLB-200 model is loaded in your browser Web Worker.",
      needsOptInDownload: false,
      needsChromeActivation: false,
    };
  }

  return {
    kind: "wasm-opt-in",
    label: "Local Offline AI Model (One-Time Download)",
    detail:
      "Chrome Built-in Translator is not available in this browser/pair. You can download the open-source NLLB-200 browser model (~350–600 MB, cached once) for unlimited offline translation.",
    needsOptInDownload: true,
    needsChromeActivation: false,
  };
}

/**
 * MUST be invoked synchronously inside a direct click handler (no prior `await`)
 * so Chrome's active user-gesture token allows downloading a `downloadable` language pack.
 */
export function warmupChromeTranslator(
  sourceIso: string,
  targetIso: string,
  onProgress?: (progress: TranslationProgress) => void
): Promise<ChromeTranslatorInstance | null> {
  if (sourceIso === targetIso) return Promise.resolve(null);

  const key = `${sourceIso}->${targetIso}`;
  const cached = chromeTranslatorCache.get(key);
  if (cached) return Promise.resolve(cached);

  const existingInFlight = chromeInFlightCreates.get(key);
  if (existingInFlight) return existingInFlight;

  const chromeApi = getChromeTranslatorApi();
  if (!chromeApi) return Promise.resolve(null);

  // IMPORTANT: Call chromeApi.create() synchronously before any await so userActivation stays active!
  const createPromise = chromeApi
    .create({
      sourceLanguage: sourceIso,
      targetLanguage: targetIso,
      monitor(monitor) {
        monitor.addEventListener("downloadprogress", (e) => {
          const loaded = typeof e.loaded === "number" ? e.loaded : 0;
          const percent = loaded <= 1 ? Math.round(loaded * 100) : Math.round(loaded);
          const clamped = Math.min(100, Math.max(0, percent));
          onProgress?.({
            percent: clamped,
            message: `Downloading Chrome ${sourceIso.toUpperCase()} → ${targetIso.toUpperCase()} pack: ${clamped}%`,
          });
        });
      },
    })
    .then((instance) => {
      chromeTranslatorCache.set(key, instance);
      chromeInFlightCreates.delete(key);
      return instance;
    })
    .catch((err) => {
      chromeInFlightCreates.delete(key);
      throw err;
    });

  chromeInFlightCreates.set(key, createPromise);
  return createPromise;
}

async function ensureWasmWorker(
  onProgress?: (progress: TranslationProgress) => void
): Promise<Worker> {
  if (wasmWorker && wasmReady) return wasmWorker;

  return new Promise<Worker>((resolve, reject) => {
    if (!wasmWorker) {
      wasmWorker = new Worker(
        new URL("./translator.worker.ts", import.meta.url),
        { type: "module" }
      );
    }

    const worker = wasmWorker;

    const handleInitMessage = (
      event: MessageEvent<{
        type: string;
        status?: string;
        file?: string;
        progress?: number;
        id?: number;
        text?: string;
        error?: string;
        message?: string;
      }>
    ) => {
      const data = event.data;
      if (!data) return;

      if (data.type === "progress") {
        const pct = typeof data.progress === "number" ? data.progress : 0;
        const shortFile = data.file ? data.file.split("/").pop() : "model";
        onProgress?.({
          percent: pct,
          message: `Caching local AI (${shortFile}): ${pct}%`,
        });
      } else if (data.type === "ready") {
        wasmReady = true;
        onProgress?.({ percent: 100, message: "Local AI translator ready." });
        worker.removeEventListener("message", handleInitMessage);
        attachWorkerRuntimeHandler(worker);
        resolve(worker);
      } else if (data.type === "error") {
        worker.removeEventListener("message", handleInitMessage);
        reject(new Error(data.message ?? "Failed to initialize local translation worker."));
      }
    };

    worker.addEventListener("message", handleInitMessage);
    worker.postMessage({ type: "init" });
  });
}

let runtimeHandlerAttached = false;

function attachWorkerRuntimeHandler(worker: Worker) {
  if (runtimeHandlerAttached) return;
  runtimeHandlerAttached = true;

  worker.addEventListener(
    "message",
    (
      event: MessageEvent<{
        type: string;
        id?: number;
        text?: string;
        error?: string;
      }>
    ) => {
      const data = event.data;
      if (!data || data.type !== "result" || typeof data.id !== "number") return;
      const job = pendingWorkerJobs.get(data.id);
      if (!job) return;
      pendingWorkerJobs.delete(data.id);
      if (data.error) {
        job.reject(new Error(data.error));
      } else {
        job.resolve(data.text ?? "");
      }
    }
  );
}

export async function preloadWasmTranslator(
  onProgress?: (progress: TranslationProgress) => void
): Promise<void> {
  await ensureWasmWorker(onProgress);
}

export interface TranslateOptions {
  text: string;
  sourceIso: string;
  targetIso: string;
  allowWasmFallback?: boolean;
  onProgress?: (progress: TranslationProgress) => void;
}

export interface TranslateResult {
  translatedText: string;
  engine: "same-language" | "chrome-ai" | "wasm-nllb";
}

export async function translateOnDevice({
  text,
  sourceIso,
  targetIso,
  allowWasmFallback = false,
  onProgress,
}: TranslateOptions): Promise<TranslateResult> {
  const trimmed = text.trim();
  if (!trimmed || sourceIso === targetIso) {
    return { translatedText: text, engine: "same-language" };
  }

  const cacheKey = `${sourceIso}|${targetIso}|${trimmed}`;
  const cached = phraseCache.get(cacheKey);
  if (cached) {
    return {
      translatedText: cached,
      engine: wasmReady ? "wasm-nllb" : "chrome-ai",
    };
  }

  // Tier 1: Chrome Built-in Translator API (call create synchronously without prior await!)
  const chromeApi = getChromeTranslatorApi();
  if (chromeApi) {
    try {
      const chromeTranslator = await warmupChromeTranslator(
        sourceIso,
        targetIso,
        onProgress
      );
      if (chromeTranslator) {
        const translated = (await chromeTranslator.translate(trimmed)).trim();
        storeInCache(cacheKey, translated);
        return { translatedText: translated, engine: "chrome-ai" };
      }
    } catch (err) {
      const domName = err instanceof Error ? err.name : "";
      const errMsg = err instanceof Error ? err.message : "";
      if (
        domName === "NotAllowedError" ||
        errMsg.toLowerCase().includes("user gesture") ||
        errMsg.toLowerCase().includes("user activation")
      ) {
        throw new Error(
          "Click the 'Enable Chrome Pack' or 'Translate' button once so Chrome can download the small offline language pack."
        );
      }
      // If language pair is genuinely unsupported in Chrome, continue to WASM fallback below
    }
  }

  // Tier 2: Transformers.js Web Worker (only when loaded or explicitly opted-in)
  if (!wasmReady && !allowWasmFallback) {
    throw new Error(
      "Chrome Built-in Translator could not run for this language pair. Click 'Download Local AI Model' to enable unlimited offline translation."
    );
  }

  const worker = await ensureWasmWorker(onProgress);
  const id = ++wasmReqId;
  const srcNllb = getNllbCodeForIso(sourceIso);
  const tgtNllb = getNllbCodeForIso(targetIso);

  const translated = await new Promise<string>((resolve, reject) => {
    pendingWorkerJobs.set(id, { resolve, reject });
    worker.postMessage({
      type: "translate",
      id,
      text: trimmed,
      srcNllb,
      tgtNllb,
    });
  });

  const clean = translated.trim();
  storeInCache(cacheKey, clean);
  return { translatedText: clean, engine: "wasm-nllb" };
}

function storeInCache(key: string, value: string): void {
  if (phraseCache.size >= MAX_PHRASE_CACHE) {
    const firstKey = phraseCache.keys().next().value;
    if (firstKey) phraseCache.delete(firstKey);
  }
  phraseCache.set(key, value);
}
