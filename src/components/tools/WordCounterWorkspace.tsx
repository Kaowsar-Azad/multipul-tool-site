"use client";

import { useCallback, useMemo, useState } from "react";
import { Check, Copy, Eraser, Sparkles, Trash2 } from "lucide-react";
import { analyzeTextStats, formatDuration } from "@/engines/utilityToolsEngine";

const SAMPLE_TEXT = `LocalDesk runs 100% inside your web browser with zero server uploads.

বাংলাদেশ ও বিশ্বের যেকোনো ভাষার লেখা এখানে সাথে সাথে গণনা করা যায়। বাংলা দাঁড়ি (।) এবং ইংরেজি বাক্য আলাদা করে সঠিকভাবে হিসাব হয়। Whether you are writing an SEO meta description, a university assignment, or a job cover letter, instant word and reading time stats keep your writing crisp.`;

const LIMITS = [
  { label: "Google Meta Title", max: 60 },
  { label: "Google Meta Description", max: 155 },
  { label: "X / Twitter Post", max: 280 },
] as const;

export function WordCounterWorkspace() {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => analyzeTextStats(text), [text]);

  const handleCopy = useCallback(async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  }, [text]);

  const cleanWhitespace = useCallback(() => {
    setText((prev) =>
      prev
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
    );
  }, []);

  const toTitleCase = useCallback(() => {
    setText((prev) =>
      prev.replace(/\b([a-zA-Z])([a-zA-Z']*)/g, (_, first: string, rest: string) =>
        `${first.toUpperCase()}${rest.toLowerCase()}`
      )
    );
  }, []);

  return (
    <section className="space-y-4">
      {/* Live Metric Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
        {[
          { label: "Words", value: String(stats.words), highlight: true },
          { label: "Characters", value: String(stats.charsWithSpaces), highlight: false },
          { label: "No Spaces", value: String(stats.charsWithoutSpaces), highlight: false },
          { label: "Sentences", value: String(stats.sentences), highlight: false },
          { label: "Paragraphs", value: String(stats.paragraphs), highlight: false },
          { label: "Read Time", value: formatDuration(stats.readingTimeSec), highlight: false },
          { label: "Speak Time", value: formatDuration(stats.speakingTimeSec), highlight: false },
        ].map((card) => (
          <div
            key={card.label}
            className={`rounded-xl border px-3 py-2.5 text-center ${
              card.highlight
                ? "col-span-2 border-accent-soft-border bg-accent-soft sm:col-span-2 lg:col-span-1"
                : "border-border bg-surface"
            }`}
          >
            <div
              className={`font-mono text-lg font-bold sm:text-xl ${
                card.highlight ? "text-accent" : "text-foreground"
              }`}
            >
              {card.value}
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-foreground-muted">
              {card.label}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Main Editor */}
        <div className="studio-elevated flex flex-col gap-3 rounded-2xl p-4 sm:p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setText(SAMPLE_TEXT)}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-semibold text-foreground hover:border-accent hover:text-accent"
              >
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                Sample (BN + EN)
              </button>
              <button
                type="button"
                onClick={cleanWhitespace}
                disabled={!text}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-medium text-foreground-secondary hover:text-foreground disabled:opacity-40"
              >
                <Eraser className="h-3.5 w-3.5" />
                Clean Spaces
              </button>
              <button
                type="button"
                onClick={() => setText((t) => t.toUpperCase())}
                disabled={!text}
                className="rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-medium text-foreground-secondary hover:text-foreground disabled:opacity-40"
              >
                UPPER
              </button>
              <button
                type="button"
                onClick={() => setText((t) => t.toLowerCase())}
                disabled={!text}
                className="rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-medium text-foreground-secondary hover:text-foreground disabled:opacity-40"
              >
                lower
              </button>
              <button
                type="button"
                onClick={toTitleCase}
                disabled={!text}
                className="rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 font-medium text-foreground-secondary hover:text-foreground disabled:opacity-40"
              >
                Title Case
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!text}
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-40"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                disabled={!text}
                onClick={() => setText("")}
                aria-label="Clear text"
                className="rounded-lg border border-border bg-surface p-1.5 text-foreground-muted hover:text-destructive disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <textarea
            rows={13}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Start typing or paste English / বাংলা text here for instant word, character, sentence, and keyword counts…"
            aria-label="Text input for word counter"
            className="w-full flex-1 rounded-xl border border-border bg-surface-subtle p-4 text-sm leading-relaxed text-foreground outline-none focus:border-accent sm:text-[15px]"
          />
        </div>

        {/* Right: SEO Limit Bars + Top Keywords */}
        <div className="space-y-4 lg:col-span-4">
          <div className="studio-card space-y-3 rounded-2xl p-4 sm:p-5">
            <h2 className="text-sm font-bold text-foreground">SEO &amp; Social Length Checks</h2>
            <div className="space-y-3">
              {LIMITS.map((item) => {
                const count = stats.charsWithSpaces;
                const pct = Math.min(100, Math.round((count / item.max) * 100));
                const over = count > item.max;
                return (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground-secondary">{item.label}</span>
                      <span
                        className={`font-mono font-semibold ${
                          over ? "text-destructive" : "text-foreground-muted"
                        }`}
                      >
                        {count} / {item.max}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className={`h-full rounded-full transition-all ${
                          over ? "bg-destructive" : count > 0 ? "bg-accent" : "bg-border"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="studio-card space-y-3 rounded-2xl p-4 sm:p-5">
            <h2 className="text-sm font-bold text-foreground">Top Keywords</h2>
            {stats.topKeywords.length === 0 ? (
              <p className="text-xs text-foreground-muted">
                Paste or type text to see keyword frequency and density.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {stats.topKeywords.map((kw) => (
                  <li
                    key={kw.word}
                    className="flex items-center justify-between rounded-lg bg-surface-subtle/70 px-2.5 py-1.5 text-xs"
                  >
                    <span className="truncate font-medium text-foreground">{kw.word}</span>
                    <span className="shrink-0 font-mono text-[11px] text-foreground-muted">
                      {kw.count}× ({kw.densityPct}%)
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
