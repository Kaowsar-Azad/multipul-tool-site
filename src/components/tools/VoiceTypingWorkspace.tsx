"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Download,
  Languages,
  Loader2,
  Mic,
  MicOff,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  SUPPORTED_LANGUAGES,
  TARGET_TRANSLATION_LANGUAGES,
  getLanguageBySpeechCode,
} from "@/config/site";
import {
  SpeechController,
  isSpeechRecognitionSupported,
  type SpeechStatus,
} from "@/engines/speech";
import {
  detectTranslationCapability,
  preloadWasmTranslator,
  translateOnDevice,
  warmupChromeTranslator,
  type TranslationCapability,
  type TranslationProgress,
} from "@/engines/translator";
import { BrowserSupportBanner } from "@/components/ui/BrowserSupportBanner";
import { triggerBlobDownload } from "@/engines/pdfFormEngine";

const DRAFT_STORAGE_KEY = "localdesk-voice-draft-v1";

const PUNCTUATION_CHIPS = [
  { label: "। (Dari)", value: "। " },
  { label: ".", value: ". " },
  { label: ",", value: ", " },
  { label: "?", value: "? " },
  { label: "!", value: "! " },
  { label: "↵ Line", value: "\n" },
] as const;

export function VoiceTypingWorkspace() {
  const [speechLang, setSpeechLang] = useState("bn-BD");
  const [targetIso, setTargetIso] = useState("en");
  const [enableTranslate, setEnableTranslate] = useState(true);
  const [autoTranslateLive, setAutoTranslateLive] = useState(true);

  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [translatedText, setTranslatedText] = useState("");

  const [speechSupported, setSpeechSupported] = useState(true);
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus>("idle");
  const [capability, setCapability] = useState<TranslationCapability | null>(null);
  const [translating, setTranslating] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<TranslationProgress | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedPane, setCopiedPane] = useState<"source" | "translated" | null>(null);

  const controllerRef = useRef<SpeechController | null>(null);
  const transcriptRef = useRef(transcript);
  transcriptRef.current = transcript;
  const enableTranslateRef = useRef(enableTranslate);
  enableTranslateRef.current = enableTranslate;
  const autoTranslateLiveRef = useRef(autoTranslateLive);
  autoTranslateLiveRef.current = autoTranslateLive;
  const targetIsoRef = useRef(targetIso);
  targetIsoRef.current = targetIso;
  const capabilityRef = useRef(capability);
  capabilityRef.current = capability;

  const sourceLang = useMemo(() => getLanguageBySpeechCode(speechLang), [speechLang]);

  const wordCount = useMemo(() => {
    const trimmed = transcript.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [transcript]);

  useEffect(() => {
    setSpeechSupported(isSpeechRecognitionSupported());
    controllerRef.current = new SpeechController();
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) setTranscript(saved);
    } catch {
      // ignore storage errors
    }
    return () => {
      controllerRef.current?.destroy();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, transcript);
    } catch {
      // ignore storage errors
    }
  }, [transcript]);

  useEffect(() => {
    let cancelled = false;
    detectTranslationCapability(sourceLang.isoCode, targetIso).then((cap) => {
      if (!cancelled) setCapability(cap);
    });
    return () => {
      cancelled = true;
    };
  }, [sourceLang.isoCode, targetIso]);

  const runTranslation = useCallback(
    async (textToTranslate: string) => {
      const clean = textToTranslate.trim();
      if (!clean) {
        setTranslatedText("");
        return;
      }
      if (sourceLang.isoCode === targetIso) {
        setTranslatedText(clean);
        return;
      }

      setTranslating(true);
      setErrorMessage(null);
      try {
        const result = await translateOnDevice({
          text: clean,
          sourceIso: sourceLang.isoCode,
          targetIso,
          allowWasmFallback: capability?.kind === "wasm-ready",
          onProgress: (p) => setDownloadProgress(p),
        });
        setTranslatedText(result.translatedText);
        const cap = await detectTranslationCapability(sourceLang.isoCode, targetIso);
        setCapability(cap);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "On-device translation failed."
        );
      } finally {
        setTranslating(false);
        setDownloadProgress(null);
      }
    },
    [sourceLang.isoCode, targetIso, capability?.kind]
  );

  const runTranslationRef = useRef(runTranslation);
  runTranslationRef.current = runTranslation;

  const handleEnableChromePack = () => {
    setErrorMessage(null);
    setDownloadProgress({
      percent: 5,
      message: `Downloading Chrome ${sourceLang.isoCode.toUpperCase()} → ${targetIso.toUpperCase()} pack...`,
    });
    void warmupChromeTranslator(sourceLang.isoCode, targetIso, (p) =>
      setDownloadProgress(p)
    )
      .then(async () => {
        const updated = await detectTranslationCapability(sourceLang.isoCode, targetIso);
        setCapability(updated);
        setDownloadProgress(null);
        if (transcriptRef.current.trim()) {
          await runTranslation(transcriptRef.current);
        }
      })
      .catch((err) => {
        setDownloadProgress(null);
        setErrorMessage(
          err instanceof Error ? err.message : "Could not download Chrome language pack."
        );
      });
  };

  const toggleDictation = () => {
    const controller = controllerRef.current;
    if (!controller) return;

    if (speechStatus === "listening") {
      controller.stop();
      return;
    }

    setErrorMessage(null);

    if (
      enableTranslate &&
      sourceLang.isoCode !== targetIso &&
      capability?.needsChromeActivation
    ) {
      setDownloadProgress({
        percent: 5,
        message: `Caching Chrome ${sourceLang.isoCode.toUpperCase()} → ${targetIso.toUpperCase()} pack...`,
      });
      void warmupChromeTranslator(sourceLang.isoCode, targetIso, (p) =>
        setDownloadProgress(p)
      )
        .then(async () => {
          const updated = await detectTranslationCapability(
            sourceLang.isoCode,
            targetIso
          );
          setCapability(updated);
          setDownloadProgress(null);
        })
        .catch(() => {
          setDownloadProgress(null);
        });
    }

    controller.start({
      lang: speechLang,
      continuous: true,
      onFinal: (spoken) => {
        const prev = transcriptRef.current;
        const next = prev ? `${prev.trimEnd()} ${spoken}` : spoken;
        transcriptRef.current = next;
        setTranscript(next);

        const curCap = capabilityRef.current;
        if (
          enableTranslateRef.current &&
          autoTranslateLiveRef.current &&
          sourceLang.isoCode !== targetIsoRef.current &&
          (!curCap || !curCap.needsOptInDownload)
        ) {
          void runTranslationRef.current(next);
        }
      },
      onInterim: (interim) => setInterimText(interim),
      onStatusChange: (status) => setSpeechStatus(status),
      onError: (msg) => setErrorMessage(msg),
    });
  };

  const handleEnableWasm = async () => {
    setErrorMessage(null);
    setDownloadProgress({ percent: 1, message: "Starting one-time local AI download..." });
    try {
      await preloadWasmTranslator((prog) => setDownloadProgress(prog));
      const updated = await detectTranslationCapability(sourceLang.isoCode, targetIso);
      setCapability(updated);
      if (transcriptRef.current.trim()) {
        await runTranslation(transcriptRef.current);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not load offline translation model."
      );
    } finally {
      setDownloadProgress(null);
    }
  };

  const copyText = async (text: string, pane: "source" | "translated") => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPane(pane);
      setTimeout(() => setCopiedPane(null), 1800);
    } catch {
      setErrorMessage("Clipboard copy blocked by browser. Select text and press Ctrl+C.");
    }
  };

  const downloadTxt = (text: string, suffix: string) => {
    if (!text.trim()) return;
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    triggerBlobDownload(blob, `localdesk-${suffix}-${Date.now()}.txt`);
  };

  const isListening = speechStatus === "listening";

  return (
    <div className="space-y-4">
      {!speechSupported && (
        <BrowserSupportBanner
          variant="warning"
          title="Live dictation works best in Chrome or Edge"
          message="Web Speech API is unavailable in this browser. You can still type or paste text below for on-device translation, or open in Chrome/Edge for voice dictation."
        />
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive-border bg-destructive-soft px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Unified Apple/DeepL-Style Studio Window */}
      <div className="studio-elevated overflow-hidden rounded-2xl">
        {/* Top Studio Command Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-subtle/60 px-4 py-3">
          {/* Left: Language + Primary Mic Trigger */}
          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="vt-speech-lang" className="sr-only">
              Voice Input Language
            </label>
            <select
              id="vt-speech-lang"
              value={speechLang}
              onChange={(e) => {
                if (isListening) controllerRef.current?.stop();
                setSpeechLang(e.target.value);
              }}
              className="h-10 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground shadow-xs transition-colors hover:border-border-strong sm:text-sm"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.speechCode} value={lang.speechCode}>
                  {lang.nativeName}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!speechSupported}
              onClick={toggleDictation}
              className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white transition-all disabled:opacity-50 sm:text-sm ${
                isListening
                  ? "bg-destructive shadow-sm hover:opacity-95"
                  : "btn-accent-glow bg-accent hover:bg-accent-hover"
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>Stop</span>
                  <span className="ml-0.5 flex h-4 items-center gap-0.5" aria-hidden="true">
                    <span className="voice-wave-bar h-3 w-0.5 rounded-full bg-white/90" />
                    <span
                      className="voice-wave-bar h-4 w-0.5 rounded-full bg-white"
                      style={{ animationDelay: "0.18s" }}
                    />
                    <span
                      className="voice-wave-bar h-2.5 w-0.5 rounded-full bg-white/90"
                      style={{ animationDelay: "0.35s" }}
                    />
                  </span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>Start Voice Typing</span>
                </>
              )}
            </button>
          </div>

          {/* Right: Translator Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={enableTranslate}
              onClick={() => setEnableTranslate((prev) => !prev)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                enableTranslate
                  ? "border-accent-soft-border bg-accent-soft text-accent"
                  : "border-border bg-surface text-foreground-muted hover:text-foreground"
              }`}
            >
              <Languages className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              <span>Translate {enableTranslate ? "ON" : "OFF"}</span>
            </button>

            {enableTranslate && (
              <>
                <label htmlFor="vt-target-lang" className="sr-only">
                  Translate Output To
                </label>
                <select
                  id="vt-target-lang"
                  value={targetIso}
                  onChange={(e) => setTargetIso(e.target.value)}
                  className="h-10 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground shadow-xs hover:border-border-strong sm:text-sm"
                >
                  {TARGET_TRANSLATION_LANGUAGES.map((lang) => (
                    <option key={lang.isoCode} value={lang.isoCode}>
                      → {lang.label}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        </div>

        {/* Slim Contextual Engine Action Strip (Only when Translate is active) */}
        {enableTranslate && sourceLang.isoCode !== targetIso && capability && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-4 py-2 text-xs">
            <div className="flex items-center gap-2 text-foreground-muted">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              <span className="font-medium text-foreground-secondary">{capability.label}</span>
            </div>

            <div className="flex items-center gap-3">
              {capability.needsChromeActivation ? (
                <button
                  type="button"
                  disabled={Boolean(downloadProgress)}
                  onClick={handleEnableChromePack}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
                >
                  {downloadProgress ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      <span>{downloadProgress.percent}%</span>
                    </>
                  ) : (
                    <span>Enable Chrome Pack (Free)</span>
                  )}
                </button>
              ) : capability.needsOptInDownload ? (
                <button
                  type="button"
                  disabled={Boolean(downloadProgress)}
                  onClick={handleEnableWasm}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-on-primary hover:opacity-90 disabled:opacity-60"
                >
                  {downloadProgress ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      <span>{downloadProgress.percent}%</span>
                    </>
                  ) : (
                    <span>Download Local AI Model</span>
                  )}
                </button>
              ) : (
                <label className="inline-flex items-center gap-1.5 font-medium text-foreground-secondary">
                  <input
                    type="checkbox"
                    checked={autoTranslateLive}
                    onChange={(e) => setAutoTranslateLive(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-accent"
                  />
                  <span>Auto-translate live</span>
                </label>
              )}
            </div>
          </div>
        )}

        {downloadProgress && (
          <div className="border-b border-border bg-accent-soft/50 px-4 py-2">
            <div className="flex items-center justify-between text-[11px] font-semibold text-accent">
              <span>{downloadProgress.message}</span>
              <span className="font-mono">{downloadProgress.percent}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-border">
              <div
                className="h-full bg-accent transition-all duration-150"
                style={{ width: `${downloadProgress.percent}%` }}
              />
            </div>
          </div>
        )}

        {/* Split Writing & Translation Studio Canvas */}
        <div
          className={`grid divide-y divide-border lg:divide-y-0 ${
            enableTranslate ? "lg:grid-cols-2 lg:divide-x" : "grid-cols-1"
          }`}
        >
          {/* Source Voice Pane */}
          <div className="flex flex-col bg-surface">
            <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-1">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isListening ? "bg-destructive animate-pulse" : "bg-border-strong"
                  }`}
                />
                <span className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">
                  {sourceLang.nativeName}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void copyText(transcript, "source")}
                  disabled={!transcript.trim()}
                  className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-foreground-muted transition-colors hover:bg-surface-subtle hover:text-foreground disabled:opacity-35"
                >
                  {copiedPane === "source" ? (
                    <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedPane === "source" ? "Copied" : "Copy"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadTxt(transcript, sourceLang.isoCode)}
                  disabled={!transcript.trim()}
                  className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-foreground-muted transition-colors hover:bg-surface-subtle hover:text-foreground disabled:opacity-35"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>.TXT</span>
                </button>
                <button
                  type="button"
                  aria-label="Clear notepad"
                  onClick={() => {
                    setTranscript("");
                    setTranslatedText("");
                    setInterimText("");
                  }}
                  disabled={!transcript.trim()}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-foreground-muted transition-colors hover:bg-destructive-soft hover:text-destructive disabled:opacity-35"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex-1 px-4 py-2">
              <label htmlFor="voice-notepad-area" className="sr-only">
                Voice transcript editor
              </label>
              <textarea
                id="voice-notepad-area"
                rows={12}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Click 'Start Voice Typing' and speak in Bangla, English, or any language — or type directly here..."
                className="min-h-[300px] w-full resize-none bg-transparent text-base leading-relaxed text-foreground placeholder:text-foreground-muted/70 focus:outline-none sm:text-[17px]"
              />
              {interimText && (
                <p className="mb-2 inline-flex items-center gap-2 rounded-lg bg-accent-soft px-3 py-1.5 text-xs font-medium text-accent">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                  <span>{interimText}</span>
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-surface-subtle/40 px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-1">
                {PUNCTUATION_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => setTranscript((prev) => `${prev}${chip.value}`)}
                    className="inline-flex h-7 items-center rounded-md border border-border bg-surface px-2 text-[11px] font-semibold text-foreground-secondary transition-colors hover:border-border-strong hover:text-foreground"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
              <span className="font-mono text-[11px] text-foreground-muted">
                {wordCount} words • {transcript.length} chars
              </span>
            </div>
          </div>

          {/* Target Translated Pane */}
          {enableTranslate && (
            <div className="flex flex-col bg-surface-subtle/25">
              <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">
                  Translated Output ({targetIso.toUpperCase()})
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={translating || !transcript.trim()}
                    onClick={() => void runTranslation(transcript)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-accent px-3 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-45"
                  >
                    {translating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Translate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyText(translatedText, "translated")}
                    disabled={!translatedText.trim()}
                    className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-foreground-muted transition-colors hover:bg-surface hover:text-foreground disabled:opacity-35"
                  >
                    {copiedPane === "translated" ? (
                      <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedPane === "translated" ? "Copied" : "Copy"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTxt(translatedText, `translated-${targetIso}`)}
                    disabled={!translatedText.trim()}
                    className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-foreground-muted transition-colors hover:bg-surface hover:text-foreground disabled:opacity-35"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>.TXT</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 px-4 py-2">
                <label htmlFor="translated-output-area" className="sr-only">
                  Translated text output
                </label>
                <textarea
                  id="translated-output-area"
                  rows={12}
                  value={translatedText}
                  onChange={(e) => setTranslatedText(e.target.value)}
                  placeholder="Your on-device translation appears here — $0 cost and zero API limits..."
                  className="min-h-[300px] w-full resize-none bg-transparent text-base leading-relaxed text-foreground placeholder:text-foreground-muted/70 focus:outline-none sm:text-[17px]"
                />
              </div>

              <div className="flex items-center justify-between border-t border-border/70 bg-surface-subtle/40 px-4 py-2.5 text-[11px] text-foreground-muted">
                <span>Runs on your device • Draft auto-saved locally</span>
                <span className="font-mono">{translatedText.length} chars</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
