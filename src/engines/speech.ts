export type SpeechStatus = "idle" | "listening" | "error" | "unsupported";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike | undefined;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike | undefined;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onresult: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEventLike) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

export function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as WindowWithSpeech;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function mapSpeechError(errorCode: string): string {
  switch (errorCode) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone permission was denied. Allow microphone access in your browser address bar and try again.";
    case "audio-capture":
      return "No working microphone was detected. Connect or unmute a microphone and retry.";
    case "no-speech":
      return "No speech detected. Speak clearly closer to the microphone.";
    case "network":
      return "Speech recognition network error. Check your internet connection (Chrome requires internet for Web Speech recognition).";
    case "aborted":
      return "Voice capture stopped.";
    default:
      return `Voice recognition error (${errorCode}). Try stopping and starting again.`;
  }
}

export interface SpeechStartOptions {
  lang: string;
  continuous: boolean;
  onFinal: (text: string) => void;
  onInterim?: (text: string) => void;
  onStatusChange?: (status: SpeechStatus) => void;
  onError?: (message: string) => void;
}

export class SpeechController {
  private recognition: SpeechRecognitionInstance | null = null;
  private shouldKeepListening = false;
  private restartTimer: ReturnType<typeof setTimeout> | null = null;
  private lastOptions: SpeechStartOptions | null = null;
  private consecutiveRestartFailures = 0;

  public start(options: SpeechStartOptions): boolean {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      options.onStatusChange?.("unsupported");
      options.onError?.(
        "Your browser does not support Web Speech API. Please use Google Chrome or Microsoft Edge for voice input."
      );
      return false;
    }

    this.stop();
    this.lastOptions = options;
    this.shouldKeepListening = options.continuous;
    this.consecutiveRestartFailures = 0;

    return this.spawnAndStart(Ctor, options);
  }

  private spawnAndStart(
    Ctor: SpeechRecognitionConstructor,
    options: SpeechStartOptions
  ): boolean {
    const instance = new Ctor();
    instance.lang = options.lang;
    instance.continuous = options.continuous;
    instance.interimResults = true;
    instance.maxAlternatives = 1;

    instance.onstart = () => {
      this.consecutiveRestartFailures = 0;
      options.onStatusChange?.("listening");
    };

    instance.onresult = (event) => {
      let interimText = "";
      let finalText = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const firstAlt = result?.[0];
        if (!result || !firstAlt) continue;
        if (result.isFinal) {
          finalText += firstAlt.transcript;
        } else {
          interimText += firstAlt.transcript;
        }
      }

      if (finalText.trim()) {
        options.onFinal(finalText.trim());
      }
      options.onInterim?.(interimText.trim());
    };

    instance.onerror = (event) => {
      // Ignore benign silence/abort in continuous mode so onend can seamlessly spawn a fresh session
      if (
        (event.error === "no-speech" || event.error === "aborted") &&
        this.shouldKeepListening
      ) {
        return;
      }
      if (event.error === "aborted" && !this.shouldKeepListening) {
        return;
      }
      this.shouldKeepListening = false;
      options.onStatusChange?.("error");
      options.onError?.(mapSpeechError(event.error));
    };

    instance.onend = () => {
      options.onInterim?.("");
      if (this.shouldKeepListening && this.lastOptions && this.recognition === instance) {
        // Spawn a fresh SpeechRecognition instance (reusing the old one often silently fails in Chrome)
        this.restartTimer = setTimeout(() => {
          if (!this.shouldKeepListening || !this.lastOptions) return;
          const FreshCtor = getSpeechRecognitionCtor();
          if (!FreshCtor) {
            this.shouldKeepListening = false;
            options.onStatusChange?.("idle");
            return;
          }
          const ok = this.spawnAndStart(FreshCtor, this.lastOptions);
          if (!ok) {
            this.consecutiveRestartFailures += 1;
            if (this.consecutiveRestartFailures >= 3) {
              this.shouldKeepListening = false;
              options.onStatusChange?.("idle");
            }
          }
        }, 200);
        return;
      }
      if (this.recognition === instance) {
        options.onStatusChange?.("idle");
      }
    };

    this.recognition = instance;
    try {
      instance.start();
      return true;
    } catch {
      if (!this.shouldKeepListening) {
        options.onStatusChange?.("error");
        options.onError?.(
          "Could not start microphone capture. Refresh the page and try again."
        );
      }
      return false;
    }
  }

  public stop(): void {
    this.shouldKeepListening = false;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (this.recognition) {
      const current = this.recognition;
      this.recognition = null;
      try {
        current.onend = null;
        current.onerror = null;
        current.onresult = null;
        current.stop();
      } catch {
        // Ignore already-stopped recognition instance
      }
    }
    this.lastOptions?.onInterim?.("");
    this.lastOptions?.onStatusChange?.("idle");
  }

  public destroy(): void {
    this.stop();
    this.lastOptions = null;
  }
}
