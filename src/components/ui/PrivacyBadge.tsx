import { ShieldCheck } from "lucide-react";

interface PrivacyBadgeProps {
  label?: string;
}

export function PrivacyBadge({
  label = "100% Browser-Only — Files Never Leave Your Device",
}: PrivacyBadgeProps) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-success-border bg-success-soft px-3.5 py-1.5 text-xs font-semibold text-success sm:text-sm">
      <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
