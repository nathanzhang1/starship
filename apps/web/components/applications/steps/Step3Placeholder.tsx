import { FileText } from "lucide-react";

export function Step3Placeholder() {
  return (
    <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-10 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100">
        <FileText className="h-6 w-6 text-slate-400" />
      </div>
      <h3 className="text-sm font-semibold text-slate-700 mb-1">
        Resume Fit Scoring
      </h3>
      <p className="text-xs text-slate-500 max-w-xs mx-auto">
        Upload a resume to get an AI-powered fit score and optimized version
        tailored to this job. Coming in Phase 3.
      </p>
    </div>
  );
}
