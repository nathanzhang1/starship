import { StatusBadge } from "@/components/applications/StatusBadge";
import { ImportanceBadge } from "@/components/applications/ImportanceBadge";
import type { ReviewFormData } from "./Step2Review";

interface Step4Props {
  formData: ReviewFormData;
  seasonName: string | undefined;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  if (!value) return null;
  return (
    <div className="flex items-start py-2 border-b border-slate-100 last:border-0">
      <span className="w-36 text-xs font-medium text-slate-500 shrink-0">{label}</span>
      <span className="text-sm text-slate-800 flex-1">{value}</span>
    </div>
  );
}

export function Step4Confirm({ formData, seasonName }: Step4Props) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        Review the details below before saving.
      </p>
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2">
        <Row label="Company" value={formData.companyName} />
        <Row label="Position" value={formData.positionName} />
        <Row label="Location" value={formData.location} />
        <Row label="Industry" value={formData.industry} />
        <Row
          label="Role Type"
          value={formData.roleType ? formData.roleType.replace("_", " ") : null}
        />
        <Row
          label="Importance"
          value={
            formData.importance ? (
              <ImportanceBadge
                importance={formData.importance || null}
                showLabel
              />
            ) : null
          }
        />
        <Row
          label="Status"
          value={
            formData.status ? (
              <StatusBadge status={formData.status} />
            ) : null
          }
        />
        <Row
          label="Date Applied"
          value={
            formData.dateApplied
              ? new Date(formData.dateApplied).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })
              : null
          }
        />
        <Row label="Season" value={seasonName} />
        {formData.applicationLink && (
          <Row
            label="Link"
            value={
              <a
                href={formData.applicationLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 hover:underline text-xs truncate max-w-xs block"
              >
                {formData.applicationLink}
              </a>
            }
          />
        )}
      </div>
    </div>
  );
}
