import { Flame, Minus, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ImportanceLevel } from "@repo/types";

interface ImportanceBadgeProps {
  importance: ImportanceLevel | null;
  showLabel?: boolean;
}

export function ImportanceBadge({
  importance,
  showLabel = false,
}: ImportanceBadgeProps) {
  if (!importance) {
    return <span className="text-slate-300">—</span>;
  }

  if (importance === "HIGH") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 text-rose-500",
          showLabel && "text-xs font-medium"
        )}
        title="High importance"
      >
        <Flame className="h-3.5 w-3.5" />
        {showLabel && "High"}
      </span>
    );
  }

  if (importance === "MEDIUM") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 text-amber-500",
          showLabel && "text-xs font-medium"
        )}
        title="Medium importance"
      >
        <Minus className="h-3.5 w-3.5" />
        {showLabel && "Medium"}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-slate-400",
        showLabel && "text-xs font-medium"
      )}
      title="Low importance"
    >
      <ChevronDown className="h-3.5 w-3.5" />
      {showLabel && "Low"}
    </span>
  );
}
