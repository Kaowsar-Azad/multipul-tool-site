import { AlertTriangle, Info } from "lucide-react";

interface BrowserSupportBannerProps {
  variant?: "warning" | "info";
  title: string;
  message: string;
}

export function BrowserSupportBanner({
  variant = "warning",
  title,
  message,
}: BrowserSupportBannerProps) {
  const isWarning = variant === "warning";

  return (
    <div
      role={isWarning ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
        isWarning
          ? "border-warning-border bg-warning-soft text-foreground"
          : "border-accent-soft-border bg-accent-soft text-foreground"
      }`}
    >
      {isWarning ? (
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-warning"
          strokeWidth={1.9}
          aria-hidden="true"
        />
      ) : (
        <Info
          className="mt-0.5 h-5 w-5 shrink-0 text-accent"
          strokeWidth={1.9}
          aria-hidden="true"
        />
      )}
      <div className="space-y-0.5">
        <p className="font-semibold text-foreground">{title}</p>
        <p className="text-foreground-secondary">{message}</p>
      </div>
    </div>
  );
}
