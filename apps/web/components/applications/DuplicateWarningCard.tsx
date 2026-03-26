import { AlertCircle, ExternalLink, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DuplicateMatch } from "@repo/types";

interface DuplicateWarningCardProps {
  matches: DuplicateMatch[];
  onDismiss: () => void;
}

export function DuplicateWarningCard({
  matches,
  onDismiss,
}: DuplicateWarningCardProps) {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex gap-3">
          <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p className="text-sm font-semibold text-amber-800">
              Possible duplicate detected
            </p>
            <ul className="space-y-1.5">
              {matches.map((m) => (
                <li key={m.applicationId} className="flex items-center gap-2">
                  <span className="text-xs text-amber-700">
                    {m.companyName} — {m.positionName}
                  </span>
                  <span className="text-xs text-amber-500 bg-amber-100 rounded-full px-1.5 py-0.5">
                    {Math.round(m.similarity * 100)}% match
                  </span>
                  <a
                    href={`/applications?highlight=${m.applicationId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-600 hover:text-amber-800"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
            <p className="text-xs text-amber-600">
              You can still log this application if it&apos;s different.
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 shrink-0 text-amber-500 hover:bg-amber-100"
          onClick={onDismiss}
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
