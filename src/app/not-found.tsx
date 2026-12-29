import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Page Not Found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <span className="rounded-full border border-border bg-surface-subtle px-3 py-1 font-mono text-xs font-semibold text-foreground-muted">
        404 — Page Not Found
      </span>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground">
        This tool or page does not exist
      </h1>
      <p className="mt-2 text-sm text-foreground-secondary">
        Jump back to the LocalDesk homepage to open Voice Form Filler, Voice Typing,
        or Mobile ↔ Laptop P2P Transfer.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-hover"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Return Home</span>
      </Link>
    </div>
  );
}
