import { Check, Minus, HelpCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { SponsorshipStatus } from "@repo/types";

interface SponsorshipIconProps {
  status: SponsorshipStatus | null;
}

export function SponsorshipIcon({ status }: SponsorshipIconProps) {
  if (!status) return <span className="text-slate-300">—</span>;

  if (status === "STATED") {
    return (
      <Tooltip>
        <TooltipTrigger>
          <Check className="h-4 w-4 text-emerald-500" />
        </TooltipTrigger>
        <TooltipContent>Sponsorship explicitly stated</TooltipContent>
      </Tooltip>
    );
  }

  if (status === "NOT_STATED") {
    return (
      <Tooltip>
        <TooltipTrigger>
          <Minus className="h-4 w-4 text-slate-400" />
        </TooltipTrigger>
        <TooltipContent>Sponsorship not mentioned</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger>
        <HelpCircle className="h-4 w-4 text-amber-400" />
      </TooltipTrigger>
      <TooltipContent>Sponsorship status unclear</TooltipContent>
    </Tooltip>
  );
}
