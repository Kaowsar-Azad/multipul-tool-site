/// <reference lib="webworker" />

import { pipeline, env } from "@huggingface/transformers";

env.allowLocalModels = false;
env.useBrowserCache = true;

type TranslationPipeline = (
  text: string,
  options: { src_lang: string; tgt_lang: string }
) => Promise<Array<{ translation_text: string }>>;

const MODEL_ID = "Xenova/nllb-200-distilled-600M";

let translatorPromise: Promise<TranslationPipeline> | null = null;

interface ProgressPayload {
  status?: string;
  file?: string;
  progress?: number;
  loaded?: number;
  total?: number;
}

type WorkerRequest =
  | { type: "init" }
  | {
      type: "translate";
      id: number;
      text: string;
      srcNllb: string;
      tgtNllb: string;
    };

async function getTranslator(): Promise<TranslationPipeline> {
  if (!translatorPromise) {
    translatorPromise = (async () => {
      const hasWebGpu =
        typeof navigator !== "undefined" && "gpu" in navigator;

      const loader = await pipeline("translation", MODEL_ID, {
        dtype: "q8",
        device: hasWebGpu ? "webgpu" : "wasm",
        progress_callback: (info: ProgressPayload) => {
          self.postMessage({
            type: "progress",
            status: info.status ?? "loading",
            file: info.file ?? "",
            progress: typeof info.progress === "number" ? Math.round(info.progress) : undefined,
          });
        },
      });
      return loader as unknown as TranslationPipeline;
    })().catch((err) => {
      translatorPromise = null;
      throw err;
    });
  }
  return translatorPromise;
}

self.addEventListener("message", async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === "init") {
    try {
      await getTranslator();
      self.postMessage({ type: "ready" });
    } catch (err) {
      self.postMessage({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to load offline translation model.",
      });
    }
    return;
  }

  if (msg.type === "translate") {
    try {
      const translator = await getTranslator();
      const output = await translator(msg.text, {
        src_lang: msg.srcNllb,
        tgt_lang: msg.tgtNllb,
      });
      const translated = output[0]?.translation_text ?? msg.text;
      self.postMessage({
        type: "result",
        id: msg.id,
        text: translated,
      });
    } catch (err) {
      self.postMessage({
        type: "result",
        id: msg.id,
        error: err instanceof Error ? err.message : "Translation failed in local worker.",
      });
    }
  }
});
