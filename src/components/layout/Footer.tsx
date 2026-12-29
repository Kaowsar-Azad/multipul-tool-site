import Link from "next/link";
import { SITE_NAME, TOOL_NAV_ITEMS } from "@/config/site";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-surface/60">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2.5 lg:col-span-2">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-blue-600 to-indigo-600 text-[11px] font-bold text-white">
                L
              </span>
              <span className="text-sm font-bold tracking-tight text-foreground">
                {SITE_NAME}
              </span>
            </div>
            <p className="max-w-sm text-[13px] leading-relaxed text-foreground-muted">
              Privacy-first browser utilities for laptop and mobile workflows.
              Zero server uploads, zero account walls, and unlimited on-device
              processing.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-foreground">Tools</h2>
            <ul className="mt-3 space-y-2 text-[13px]">
              {TOOL_NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-foreground-muted transition-colors hover:text-foreground"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-foreground">Resources</h2>
            <ul className="mt-3 space-y-2 text-[13px]">
              <li>
                <Link
                  href="/privacy"
                  className="text-foreground-muted transition-colors hover:text-foreground"
                >
                  Privacy &amp; Architecture
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="text-foreground-muted transition-colors hover:text-foreground"
                >
                  Browser Compatibility
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-border pt-6 text-xs text-foreground-muted sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {SITE_NAME}. Built to run locally in your browser.</p>
          <p>Optimized for Google Chrome &amp; Microsoft Edge.</p>
        </div>
      </div>
    </footer>
  );
}
