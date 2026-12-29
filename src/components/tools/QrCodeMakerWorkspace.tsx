"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Download,
  Globe,
  Mail,
  Phone,
  QrCode,
  Type,
  Wifi,
} from "lucide-react";
import {
  buildQrPayload,
  generateQrOutputs,
  type QrErrorLevel,
  type QrMode,
  type QrPayloadFields,
} from "@/engines/utilityToolsEngine";
import { downloadBlob } from "@/lib/fileDownload";

const TABS: readonly { id: QrMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "url", label: "URL", icon: Globe },
  { id: "text", label: "Text", icon: Type },
  { id: "wifi", label: "Wi-Fi", icon: Wifi },
  { id: "phone", label: "Phone", icon: Phone },
  { id: "email", label: "Email", icon: Mail },
];

export function QrCodeMakerWorkspace() {
  const [fields, setFields] = useState<QrPayloadFields>({
    mode: "url",
    url: "https://localdesk.pages.dev",
    text: "Hello from LocalDesk!",
    wifiSsid: "",
    wifiPassword: "",
    wifiSecurity: "WPA",
    wifiHidden: false,
    phone: "+8801700000000",
    emailTo: "hello@example.com",
    emailSubject: "",
    emailBody: "",
  });

  const [darkColor, setDarkColor] = useState("#09090b");
  const [lightColor, setLightColor] = useState("#ffffff");
  const [errorLevel, setErrorLevel] = useState<QrErrorLevel>("M");
  const [margin, setMargin] = useState<number>(2);

  const [pngDataUrl, setPngDataUrl] = useState<string>("");
  const [svgString, setSvgString] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const payload = buildQrPayload(fields);

  useEffect(() => {
    if (!payload) {
      setPngDataUrl("");
      setSvgString("");
      return;
    }
    let cancelled = false;
    setErrorMsg(null);
    const timer = setTimeout(async () => {
      try {
        const res = await generateQrOutputs(payload, {
          darkColor,
          lightColor,
          errorCorrectionLevel: errorLevel,
          margin,
        });
        if (!cancelled) {
          setPngDataUrl(res.pngDataUrl);
          setSvgString(res.svgString);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : "Could not generate QR code.");
        }
      }
    }, 80);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [payload, darkColor, lightColor, errorLevel, margin]);

  const update = useCallback(
    <K extends keyof QrPayloadFields>(key: K, val: QrPayloadFields[K]) => {
      setFields((prev) => ({ ...prev, [key]: val }));
    },
    []
  );

  const downloadPng = useCallback(() => {
    if (!pngDataUrl) return;
    const a = document.createElement("a");
    a.href = pngDataUrl;
    a.download = `localdesk-qr-${fields.mode}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [pngDataUrl, fields.mode]);

  const downloadSvg = useCallback(() => {
    if (!svgString) return;
    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    downloadBlob(blob, `localdesk-qr-${fields.mode}.svg`);
  }, [svgString, fields.mode]);

  return (
    <section className="space-y-4">
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-destructive-border bg-destructive-soft px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Content & Style Controls */}
        <div className="studio-card space-y-5 rounded-2xl p-5 lg:col-span-7">
          {/* Type Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-border pb-4">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = fields.mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => update("mode", tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                    active
                      ? "border-accent bg-accent-soft text-accent shadow-sm"
                      : "border-border bg-surface-subtle text-foreground-secondary hover:text-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Mode-Specific Inputs */}
          <div className="space-y-3">
            {fields.mode === "url" && (
              <label className="block space-y-1.5 text-xs">
                <span className="font-semibold text-foreground-secondary">Website URL</span>
                <input
                  type="url"
                  value={fields.url}
                  onChange={(e) => update("url", e.target.value)}
                  placeholder="https://example.com"
                  className="w-full rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-accent"
                />
              </label>
            )}

            {fields.mode === "text" && (
              <label className="block space-y-1.5 text-xs">
                <span className="font-semibold text-foreground-secondary">
                  Plain Text (English or বাংলা)
                </span>
                <textarea
                  rows={4}
                  value={fields.text}
                  onChange={(e) => update("text", e.target.value)}
                  placeholder="Enter any message, note, or contact info…"
                  className="w-full rounded-xl border border-border bg-surface-subtle p-3 text-sm text-foreground outline-none focus:border-accent"
                />
              </label>
            )}

            {fields.mode === "wifi" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-foreground-secondary">Network Name (SSID)</span>
                  <input
                    type="text"
                    value={fields.wifiSsid}
                    onChange={(e) => update("wifiSsid", e.target.value)}
                    placeholder="MyHomeWiFi"
                    className="w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-foreground-secondary">Security</span>
                  <select
                    value={fields.wifiSecurity}
                    onChange={(e) =>
                      update("wifiSecurity", e.target.value as "WPA" | "WEP" | "nopass")
                    }
                    className="w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
                  >
                    <option value="WPA">WPA / WPA2 / WPA3</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">Open (No Password)</option>
                  </select>
                </label>
                {fields.wifiSecurity !== "nopass" && (
                  <label className="space-y-1 text-xs sm:col-span-2">
                    <span className="font-semibold text-foreground-secondary">Wi-Fi Password</span>
                    <input
                      type="text"
                      value={fields.wifiPassword}
                      onChange={(e) => update("wifiPassword", e.target.value)}
                      placeholder="Enter Wi-Fi password"
                      className="w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
                    />
                  </label>
                )}
              </div>
            )}

            {fields.mode === "phone" && (
              <label className="block space-y-1.5 text-xs">
                <span className="font-semibold text-foreground-secondary">Phone Number</span>
                <input
                  type="tel"
                  value={fields.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  placeholder="+8801700000000"
                  className="w-full rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-sm text-foreground"
                />
              </label>
            )}

            {fields.mode === "email" && (
              <div className="space-y-3">
                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-foreground-secondary">Recipient Email</span>
                  <input
                    type="email"
                    value={fields.emailTo}
                    onChange={(e) => update("emailTo", e.target.value)}
                    placeholder="contact@example.com"
                    className="w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-foreground-secondary">Subject (Optional)</span>
                  <input
                    type="text"
                    value={fields.emailSubject}
                    onChange={(e) => update("emailSubject", e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-foreground-secondary">Message (Optional)</span>
                  <textarea
                    rows={2}
                    value={fields.emailBody}
                    onChange={(e) => update("emailBody", e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface-subtle p-2.5 text-sm text-foreground"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Style Controls */}
          <div className="grid grid-cols-2 gap-3 border-t border-border pt-4 sm:grid-cols-4">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-foreground-muted">QR Color</span>
              <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-2 py-1">
                <input
                  type="color"
                  value={darkColor}
                  onChange={(e) => setDarkColor(e.target.value)}
                  className="h-6 w-7 cursor-pointer rounded bg-transparent"
                />
                <span className="font-mono text-[11px] text-foreground">{darkColor}</span>
              </div>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-medium text-foreground-muted">Background</span>
              <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-2 py-1">
                <input
                  type="color"
                  value={lightColor}
                  onChange={(e) => setLightColor(e.target.value)}
                  className="h-6 w-7 cursor-pointer rounded bg-transparent"
                />
                <span className="font-mono text-[11px] text-foreground">{lightColor}</span>
              </div>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-medium text-foreground-muted">Error Correction</span>
              <select
                value={errorLevel}
                onChange={(e) => setErrorLevel(e.target.value as QrErrorLevel)}
                className="w-full rounded-lg border border-border bg-surface-subtle px-2 py-1.5 text-xs font-semibold text-foreground"
              >
                <option value="L">L (7%)</option>
                <option value="M">M (15%)</option>
                <option value="Q">Q (25%)</option>
                <option value="H">H (30% Best)</option>
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-medium text-foreground-muted">Quiet Border</span>
              <select
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                className="w-full rounded-lg border border-border bg-surface-subtle px-2 py-1.5 text-xs font-semibold text-foreground"
              >
                <option value={1}>Tight (1)</option>
                <option value={2}>Standard (2)</option>
                <option value={4}>Wide (4)</option>
              </select>
            </label>
          </div>
        </div>

        {/* Right: Instant High-Res Preview & Downloads */}
        <div className="studio-elevated dot-surface flex flex-col items-center justify-between gap-5 rounded-2xl p-6 lg:col-span-5">
          <div className="flex flex-1 flex-col items-center justify-center gap-3">
            {pngDataUrl ? (
              <div className="rounded-2xl border border-border bg-white p-4 shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pngDataUrl}
                  alt="Generated QR code preview"
                  className="h-56 w-56 object-contain sm:h-64 sm:w-64"
                />
              </div>
            ) : (
              <div className="flex h-56 w-56 flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-surface text-center text-xs text-foreground-muted">
                <QrCode className="mb-2 h-8 w-8 opacity-40" />
                Enter content on the left to generate a permanent QR code
              </div>
            )}

            {payload && (
              <div className="max-w-full truncate rounded-lg border border-border bg-surface px-3 py-1 font-mono text-[11px] text-foreground-muted">
                {payload}
              </div>
            )}
          </div>

          <div className="grid w-full grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!pngDataUrl}
              onClick={downloadPng}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50 sm:text-sm"
            >
              <Download className="h-4 w-4" />
              PNG (1024px)
            </button>
            <button
              type="button"
              disabled={!svgString}
              onClick={downloadSvg}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-surface-subtle disabled:opacity-50 sm:text-sm"
            >
              <Download className="h-4 w-4 text-accent" />
              Vector SVG
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
