"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Mic,
  MicOff,
  Printer,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { SpeechController, isSpeechRecognitionSupported, type SpeechStatus } from "@/engines/speech";

type TemplateId = "modern" | "classic" | "minimal";

interface CoverLetterDraft {
  template: TemplateId;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  date: string;
  recipientName: string;
  companyName: string;
  roleTitle: string;
  salutation: string;
  body: string;
  closing: string;
}

const STORAGE_KEY = "localdesk_cover_letter_v1";

function getTodayFormatted(): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date());
  } catch {
    return "2026";
  }
}

const DEFAULT_DRAFT: CoverLetterDraft = {
  template: "modern",
  fullName: "Ariful Islam",
  email: "ariful.islam@example.com",
  phone: "+880 1700-000000",
  location: "Dhaka, Bangladesh",
  date: "",
  recipientName: "Hiring Manager",
  companyName: "Acme Technologies Ltd.",
  roleTitle: "Junior Software Engineer",
  salutation: "Dear Hiring Manager,",
  body: `I am writing to express my strong interest in the Junior Software Engineer position at Acme Technologies Ltd. With hands-on experience building responsive web applications using TypeScript, React, and Next.js, I am eager to contribute clean, reliable code to your engineering team.

During my recent academic and personal projects, I focused on performance optimization, accessible user interfaces, and solving real-world user problems without unnecessary complexity. I thrive in collaborative environments and enjoy turning unclear requirements into dependable, maintainable features.

Thank you for your time and consideration. I would welcome the opportunity to discuss how my skills and enthusiasm align with your team's goals.`,
  closing: "Sincerely,",
};

const STARTER_PRESETS: Record<
  "graduate" | "experienced" | "internship",
  { label: string; roleTitle: string; body: string }
> = {
  graduate: {
    label: "Fresh Graduate",
    roleTitle: "Management Trainee / Junior Executive",
    body: `I am excited to apply for the Management Trainee position at your organization. As a recent university graduate with strong analytical skills, practical project leadership, and fluency in both Bengali and English communication, I am eager to begin my career with a forward-thinking team.

Throughout my degree, I consistently took ownership of team deliverables, organized data-driven reports, and adapted quickly to new software tools. I am confident that my strong work ethic, fast learning curve, and attention to detail will add immediate value to your department.

Thank you for reviewing my application. I look forward to the opportunity to interview and discuss how I can contribute.`,
  },
  experienced: {
    label: "Experienced Role",
    roleTitle: "Senior Operations Specialist",
    body: `I am writing to apply for the Senior Operations Specialist role. Over the past four years, I have led cross-functional workflows, streamlined reporting processes, and consistently improved turnaround accuracy across high-volume client projects.

In my current role, I introduced structured quality checklists that cut recurring errors by over 30% while mentoring three junior teammates. Your focus on operational excellence and sustainable growth closely matches my professional strengths.

I would appreciate the chance to discuss how my track record can support your upcoming milestones. Thank you for your time and consideration.`,
  },
  internship: {
    label: "Internship",
    roleTitle: "Summer Intern",
    body: `I am thrilled to submit my application for the Summer Internship program. As an undergraduate student passionate about practical industry experience, I admire your team's recent work and would be honored to learn from and contribute to your ongoing projects.

Through coursework and independent projects, I have developed solid foundational skills in research, structured writing, and modern digital tools. I bring curiosity, dependability, and a willingness to take initiative on day-to-day tasks.

Thank you for considering my application. I would love the opportunity to speak further about how I can support your team.`,
  },
};

export function CoverLetterWorkspace() {
  const [draft, setDraft] = useState<CoverLetterDraft>(DEFAULT_DRAFT);
  const [copied, setCopied] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus>("idle");
  const [speechLang, setSpeechLang] = useState<"en-US" | "bn-BD">("en-US");
  const [interimText, setInterimText] = useState("");
  const speechRef = useRef<SpeechController | null>(null);

  useEffect(() => {
    setSpeechSupported(isSpeechRecognitionSupported());
    speechRef.current = new SpeechController();

    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<CoverLetterDraft>;
        setDraft((prev) => ({
          ...prev,
          ...parsed,
          date: parsed.date || getTodayFormatted(),
        }));
      } else {
        setDraft((prev) => ({ ...prev, date: getTodayFormatted() }));
      }
    } catch {
      setDraft((prev) => ({ ...prev, date: getTodayFormatted() }));
    }

    return () => {
      speechRef.current?.destroy();
    };
  }, []);

  useEffect(() => {
    if (!draft.date) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors in private mode
    }
  }, [draft]);

  const updateField = useCallback(
    <K extends keyof CoverLetterDraft>(key: K, value: CoverLetterDraft[K]) => {
      setDraft((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const toggleDictation = useCallback(() => {
    const ctrl = speechRef.current;
    if (!ctrl) return;
    if (speechStatus === "listening") {
      ctrl.stop();
      return;
    }
    ctrl.start({
      lang: speechLang,
      continuous: true,
      onStatusChange: setSpeechStatus,
      onInterim: setInterimText,
      onFinal: (spoken) => {
        setDraft((prev) => ({
          ...prev,
          body: prev.body.trim()
            ? `${prev.body.trimEnd()} ${spoken}`
            : spoken,
        }));
      },
    });
  }, [speechStatus, speechLang]);

  const handleCopyPlain = useCallback(async () => {
    const text = [
      draft.fullName,
      [draft.email, draft.phone, draft.location].filter(Boolean).join(" | "),
      "",
      draft.date,
      "",
      draft.recipientName,
      draft.companyName,
      draft.roleTitle ? `Subject: Application for ${draft.roleTitle}` : "",
      "",
      draft.salutation,
      "",
      draft.body,
      "",
      draft.closing,
      draft.fullName,
    ]
      .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
      .join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  }, [draft]);

  const handleReset = useCallback(() => {
    const fresh = { ...DEFAULT_DRAFT, date: getTodayFormatted() };
    setDraft(fresh);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const paragraphs = draft.body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section className="space-y-4">
      {/* Top Action Strip */}
      <div className="studio-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="mr-1 font-semibold text-foreground-muted">Template:</span>
          {(["modern", "classic", "minimal"] as TemplateId[]).map((tpl) => (
            <button
              key={tpl}
              type="button"
              onClick={() => updateField("template", tpl)}
              className={`rounded-lg border px-3 py-1.5 font-semibold capitalize transition-colors ${
                draft.template === tpl
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border bg-surface-subtle text-foreground-secondary hover:text-foreground"
              }`}
            >
              {tpl}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-foreground-muted hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => void handleCopyPlain()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied!" : "Copy Text"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover"
          >
            <Printer className="h-3.5 w-3.5" />
            Save as PDF / Print
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Form Inputs */}
        <div className="studio-card space-y-4 rounded-2xl p-4 sm:p-5 lg:col-span-5">
          {/* Starter Presets */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-border pb-3 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-foreground-muted">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              Starter:
            </span>
            {(Object.keys(STARTER_PRESETS) as Array<keyof typeof STARTER_PRESETS>).map((key) => {
              const starter = STARTER_PRESETS[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      roleTitle: starter.roleTitle,
                      body: starter.body,
                    }))
                  }
                  className="rounded-md border border-border bg-surface-subtle px-2.5 py-1 font-medium text-foreground-secondary hover:border-accent hover:text-accent"
                >
                  {starter.label}
                </button>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-foreground-muted">Your Full Name</span>
              <input
                type="text"
                value={draft.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
                className="w-full rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm text-foreground"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-foreground-muted">Email</span>
              <input
                type="email"
                value={draft.email}
                onChange={(e) => updateField("email", e.target.value)}
                className="w-full rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm text-foreground"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-foreground-muted">Phone</span>
              <input
                type="text"
                value={draft.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                className="w-full rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm text-foreground"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-foreground-muted">City / Location</span>
              <input
                type="text"
                value={draft.location}
                onChange={(e) => updateField("location", e.target.value)}
                className="w-full rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm text-foreground"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-foreground-muted">Target Role / Position</span>
              <input
                type="text"
                value={draft.roleTitle}
                onChange={(e) => updateField("roleTitle", e.target.value)}
                className="w-full rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm text-foreground"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-foreground-muted">Company Name</span>
              <input
                type="text"
                value={draft.companyName}
                onChange={(e) => updateField("companyName", e.target.value)}
                className="w-full rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm text-foreground"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-foreground-muted">Recipient</span>
              <input
                type="text"
                value={draft.recipientName}
                onChange={(e) => updateField("recipientName", e.target.value)}
                className="w-full rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm text-foreground"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-foreground-muted">Date</span>
              <input
                type="text"
                value={draft.date}
                onChange={(e) => updateField("date", e.target.value)}
                className="w-full rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm text-foreground"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground-secondary">
                Letter Body (Separate paragraphs with a blank line)
              </span>
              {speechSupported && (
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Dictation language"
                    value={speechLang}
                    onChange={(e) => setSpeechLang(e.target.value as "en-US" | "bn-BD")}
                    className="rounded-md border border-border bg-surface-subtle px-2 py-1 text-[11px] font-medium text-foreground"
                  >
                    <option value="en-US">EN</option>
                    <option value="bn-BD">বাংলা</option>
                  </select>
                  <button
                    type="button"
                    onClick={toggleDictation}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      speechStatus === "listening"
                        ? "bg-destructive text-white"
                        : "bg-accent-soft text-accent hover:bg-accent hover:text-white"
                    }`}
                  >
                    {speechStatus === "listening" ? (
                      <>
                        <MicOff className="h-3 w-3" />
                        Stop
                      </>
                    ) : (
                      <>
                        <Mic className="h-3 w-3" />
                        Dictate
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
            {interimText && (
              <div className="rounded-lg bg-accent-soft px-2.5 py-1 text-xs italic text-accent">
                Listening: “{interimText}”
              </div>
            )}
            <textarea
              rows={9}
              value={draft.body}
              onChange={(e) => updateField("body", e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-subtle p-3 text-sm leading-relaxed text-foreground outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-foreground-muted">Salutation</span>
              <input
                type="text"
                value={draft.salutation}
                onChange={(e) => updateField("salutation", e.target.value)}
                className="w-full rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm text-foreground"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-foreground-muted">Sign-off</span>
              <input
                type="text"
                value={draft.closing}
                onChange={(e) => updateField("closing", e.target.value)}
                className="w-full rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm text-foreground"
              />
            </label>
          </div>
        </div>

        {/* Right: Clean A4 Print Preview */}
        <div className="studio-elevated dot-surface flex items-start justify-center rounded-2xl p-4 sm:p-6 lg:col-span-7">
          <article
            className={`docx-print-target w-full max-w-[680px] rounded-xl border border-zinc-200 bg-white text-zinc-900 shadow-lg ${
              draft.template === "modern"
                ? "overflow-hidden"
                : draft.template === "classic"
                ? "p-8 sm:p-11 font-serif"
                : "p-8 sm:p-11"
            }`}
          >
            {draft.template === "modern" ? (
              <>
                <div className="border-b-4 border-blue-600 bg-slate-50 px-8 py-7 sm:px-10">
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                    {draft.fullName || "Your Name"}
                  </h2>
                  {draft.roleTitle && (
                    <p className="mt-0.5 text-sm font-semibold text-blue-600">
                      Applicant — {draft.roleTitle}
                    </p>
                  )}
                  <p className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-600">
                    {draft.email && <span>{draft.email}</span>}
                    {draft.phone && <span>• {draft.phone}</span>}
                    {draft.location && <span>• {draft.location}</span>}
                  </p>
                </div>
                <div className="space-y-4 px-8 py-8 text-[13.5px] leading-relaxed text-slate-800 sm:px-10">
                  {draft.date && <p className="text-xs font-medium text-slate-500">{draft.date}</p>}
                  <div>
                    <p className="font-semibold text-slate-900">{draft.recipientName}</p>
                    <p className="text-slate-600">{draft.companyName}</p>
                  </div>
                  {draft.roleTitle && (
                    <p className="font-semibold text-slate-900">
                      Re: Application for {draft.roleTitle}
                    </p>
                  )}
                  <p className="pt-1 font-medium text-slate-900">{draft.salutation}</p>
                  {paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                  <div className="pt-4">
                    <p>{draft.closing}</p>
                    <p className="mt-3 text-base font-bold text-slate-900">{draft.fullName}</p>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-4 text-[13.5px] leading-relaxed text-zinc-800">
                <div
                  className={
                    draft.template === "classic"
                      ? "border-b border-zinc-300 pb-4 text-center"
                      : "pb-3"
                  }
                >
                  <h2 className="text-2xl font-bold text-zinc-950">
                    {draft.fullName || "Your Name"}
                  </h2>
                  <p className="mt-1 text-xs text-zinc-600">
                    {[draft.location, draft.phone, draft.email].filter(Boolean).join(" • ")}
                  </p>
                </div>

                {draft.date && <p className="text-xs text-zinc-600">{draft.date}</p>}

                <div>
                  <p className="font-semibold text-zinc-900">{draft.recipientName}</p>
                  <p className="text-zinc-700">{draft.companyName}</p>
                </div>

                {draft.roleTitle && (
                  <p className="font-semibold text-zinc-900">
                    Subject: Application for {draft.roleTitle}
                  </p>
                )}

                <p className="pt-1">{draft.salutation}</p>
                {paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
                <div className="pt-4">
                  <p>{draft.closing}</p>
                  <p className="mt-3 font-bold text-zinc-950">{draft.fullName}</p>
                </div>
              </div>
            )}
          </article>
        </div>
      </div>
    </section>
  );
}
