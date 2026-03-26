import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SponsorshipWarningBannerProps {
  sponsorshipNote: string | null;
  onContinue: () => void;
  onCancel: () => void;
}

export function SponsorshipWarningBanner({
  sponsorshipNote,
  onContinue,
  onCancel,
}: SponsorshipWarningBannerProps) {
  return (
    <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
      <div className="flex gap-3">
        <AlertTriangle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
        <div className="flex-1 space-y-2">
          <p className="text-sm font-semibold text-rose-800">
            This role may require US citizenship or green card
          </p>
          {sponsorshipNote && (
            <p className="text-xs text-rose-600 italic">
              &ldquo;{sponsorshipNote}&rdquo;
            </p>
          )}
          <p className="text-xs text-rose-700">
            Your settings indicate you require visa sponsorship. This role may
            not be a match.
          </p>
          <div className="flex gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              onClick={onContinue}
              className="h-7 text-xs border-rose-300 text-rose-700 hover:bg-rose-100"
            >
              Log it anyway
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onCancel}
              className="h-7 text-xs text-rose-600 hover:bg-rose-100"
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
