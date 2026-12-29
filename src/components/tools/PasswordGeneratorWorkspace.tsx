"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, RefreshCw, ShieldCheck } from "lucide-react";
import {
  generateSecurePassword,
  type PasswordOptions,
  type PasswordResult,
} from "@/engines/utilityToolsEngine";

export function PasswordGeneratorWorkspace() {
  const [options, setOptions] = useState<PasswordOptions>({
    length: 18,
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
    excludeAmbiguous: false,
  });

  const [primary, setPrimary] = useState<PasswordResult | null>(null);
  const [batch, setBatch] = useState<PasswordResult[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const regenerateAll = useCallback((opts: PasswordOptions) => {
    setPrimary(generateSecurePassword(opts));
    setBatch(Array.from({ length: 5 }, () => generateSecurePassword(opts)));
  }, []);

  useEffect(() => {
    regenerateAll(options);
  }, [options, regenerateAll]);

  const toggleOption = useCallback(
    (key: Exclude<keyof PasswordOptions, "length">) => {
      setOptions((prev) => {
        const next = { ...prev, [key]: !prev[key] };
        if (!next.uppercase && !next.lowercase && !next.numbers && !next.symbols) {
          return prev;
        }
        return next;
      });
    },
    []
  );

  const copyText = useCallback(async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
    } catch {
      // Clipboard blocked
    }
  }, []);

  const strengthBarWidth =
    primary === null
      ? "0%"
      : primary.strengthLabel === "Very Strong"
      ? "100%"
      : primary.strengthLabel === "Strong"
      ? "78%"
      : primary.strengthLabel === "Fair"
      ? "50%"
      : "25%";

  const strengthColor =
    primary === null
      ? "bg-border"
      : primary.strengthLabel === "Very Strong" || primary.strengthLabel === "Strong"
      ? "bg-success"
      : primary.strengthLabel === "Fair"
      ? "bg-warning"
      : "bg-destructive";

  return (
    <section className="space-y-5">
      {/* Primary Password Display */}
      <div className="studio-elevated space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1 overflow-x-auto rounded-xl border border-border-strong bg-surface-subtle px-4 py-3.5 font-mono text-base font-bold tracking-wide text-foreground sm:text-xl">
            {primary ? primary.password : "Generating locally…"}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => regenerateAll(options)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-semibold text-foreground hover:bg-surface-subtle"
            >
              <RefreshCw className="h-4 w-4" />
              New
            </button>
            <button
              type="button"
              disabled={!primary}
              onClick={() => primary && void copyText(primary.password, "primary")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              {copiedId === "primary" ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>

        {/* Strength Meter */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <ShieldCheck className="h-4 w-4 text-success" />
              Strength:{" "}
              <span className="text-accent">{primary?.strengthLabel ?? "—"}</span>
            </span>
            <span className="font-mono text-foreground-muted">
              {primary ? `${primary.entropyBits} bits of entropy • pool ${primary.poolSize}` : ""}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
            <div
              className={`h-full rounded-full transition-all duration-300 ${strengthColor}`}
              style={{ width: strengthBarWidth }}
            />
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Options Card */}
        <div className="studio-card space-y-5 rounded-2xl p-5 lg:col-span-6">
          <label className="block space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold text-foreground">Password Length</span>
              <span className="rounded-lg bg-accent-soft px-2.5 py-0.5 font-mono text-sm font-bold text-accent">
                {options.length}
              </span>
            </div>
            <input
              type="range"
              min={8}
              max={64}
              value={options.length}
              onChange={(e) =>
                setOptions((prev) => ({ ...prev, length: Number(e.target.value) }))
              }
              className="w-full accent-accent"
            />
            <div className="flex justify-between font-mono text-[11px] text-foreground-muted">
              <span>8</span>
              <span>16</span>
              <span>24</span>
              <span>32</span>
              <span>64</span>
            </div>
          </label>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {(
              [
                ["uppercase", "Uppercase (A–Z)"],
                ["lowercase", "Lowercase (a–z)"],
                ["numbers", "Numbers (0–9)"],
                ["symbols", "Symbols (!@#$%&)"],
                ["excludeAmbiguous", "Exclude Ambiguous (0, O, l, 1, I)"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                  key === "excludeAmbiguous" ? "sm:col-span-2" : ""
                } ${
                  options[key]
                    ? "border-accent-soft-border bg-accent-soft/70 text-foreground"
                    : "border-border bg-surface-subtle text-foreground-muted"
                }`}
              >
                <input
                  type="checkbox"
                  checked={options[key]}
                  onChange={() => toggleOption(key)}
                  className="h-4 w-4 accent-accent"
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        {/* Batch of 5 Passwords */}
        <div className="studio-card space-y-3 rounded-2xl p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Quick Batch (5 Alternatives)</h2>
            <button
              type="button"
              onClick={() => regenerateAll(options)}
              className="text-xs font-semibold text-accent hover:underline"
            >
              Refresh List
            </button>
          </div>
          <ul className="space-y-2">
            {batch.map((item, idx) => {
              const id = `batch-${idx}`;
              return (
                <li
                  key={id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle/60 px-3 py-2"
                >
                  <code className="min-w-0 flex-1 truncate font-mono text-xs text-foreground sm:text-sm">
                    {item.password}
                  </code>
                  <button
                    type="button"
                    onClick={() => void copyText(item.password, id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-foreground hover:border-accent hover:text-accent"
                  >
                    {copiedId === id ? (
                      <>
                        <Check className="h-3 w-3 text-success" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy
                      </>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
