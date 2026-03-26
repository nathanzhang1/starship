import { cn } from "@/lib/utils";
import type { ApplicationStatus } from "@repo/types";

const STATUS_CONFIG: Record<
  ApplicationStatus,
  { label: string; className: string }
> = {
  SUBMITTED: {
    label: "Submitted",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
  OA: {
    label: "OA",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  PHONE_SCREEN: {
    label: "Phone Screen",
    className: "bg-violet-50 text-violet-700 border-violet-200",
  },
  INTERVIEW: {
    label: "Interview",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  OFFER: {
    label: "Offer",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-rose-50 text-rose-600 border-rose-200",
  },
  WITHDRAWN: {
    label: "Withdrawn",
    className: "bg-slate-100 text-slate-500 border-slate-200",
  },
  GHOSTED: {
    label: "Ghosted",
    className: "bg-slate-50 text-slate-400 border-slate-200 italic",
  },
};

interface StatusBadgeProps {
  status: ApplicationStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        config.className,
        className
      )}
    >
      {config.label}
    </span>
  );
}

export { STATUS_CONFIG };
