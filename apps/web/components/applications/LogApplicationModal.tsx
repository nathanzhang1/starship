"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, ChevronLeft, ChevronRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Step1Input } from "./steps/Step1Input";
import { Step2Review, type ReviewFormData } from "./steps/Step2Review";
import { Step3Placeholder } from "./steps/Step3Placeholder";
import { Step4Confirm } from "./steps/Step4Confirm";
import { useCreateApplication } from "@/hooks/useCreateApplication";
import { seasonsApi } from "@/lib/api";
import type { ParsedJD, DuplicateMatch } from "@repo/types";
import { format } from "date-fns";

const STEPS = [
  { label: "Input", num: 1 },
  { label: "Review", num: 2 },
  { label: "Resume", num: 3 },
  { label: "Confirm", num: 4 },
];

function defaultFormData(parsed?: ParsedJD, seasonId?: string): ReviewFormData {
  return {
    companyName: parsed?.companyName ?? "",
    positionName: parsed?.positionName ?? "",
    location: parsed?.locations?.[0] ?? "",
    industry: parsed?.industry ?? "",
    applicationLink: "",
    roleType: parsed?.roleType ?? "",
    importance: parsed?.importance ?? "",
    sponsorshipStatus: parsed?.sponsorshipStatus ?? "",
    dateApplied: format(new Date(), "yyyy-MM-dd"),
    seasonId: seasonId ?? "",
    status: "SUBMITTED",
    jobDescription: "",
  };
}

interface LogApplicationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LogApplicationModal({
  open,
  onOpenChange,
}: LogApplicationModalProps) {
  const [step, setStep] = useState(1);
  const [parsed, setParsed] = useState<ParsedJD | null>(null);
  const [rawText, setRawText] = useState("");
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);
  const [formData, setFormData] = useState<ReviewFormData>(defaultFormData());
  const [saveError, setSaveError] = useState("");

  const createApplication = useCreateApplication();
  const qc = useQueryClient();

  const { data: seasons } = useQuery({
    queryKey: ["seasons"],
    queryFn: seasonsApi.list,
  });

  function handleClose() {
    if (createApplication.isPending) return;
    onOpenChange(false);
    // Reset after animation
    setTimeout(() => {
      setStep(1);
      setParsed(null);
      setRawText("");
      setDuplicates([]);
      setFormData(defaultFormData());
      setSaveError("");
    }, 200);
  }

  function handleParsed(result: ParsedJD, text: string) {
    const activeSeason = seasons?.find((s) => s.isActive) ?? seasons?.[0];
    setParsed(result);
    setRawText(text);
    setFormData(defaultFormData(result, activeSeason?.id));
    setStep(2);
  }

  function handleNext() {
    if (step === 2) {
      // Validate required fields
      if (!formData.companyName.trim() || !formData.positionName.trim()) {
        return; // validation handled inline
      }
    }
    setStep((s) => Math.min(s + 1, 4));
  }

  function handleBack() {
    setStep((s) => Math.max(s - 1, 1));
  }

  async function handleSave() {
    setSaveError("");
    try {
      await createApplication.mutateAsync({
        seasonId: formData.seasonId || undefined,
        companyName: formData.companyName,
        positionName: formData.positionName,
        location: formData.location || undefined,
        industry: formData.industry || undefined,
        applicationLink: formData.applicationLink || undefined,
        jobDescription: rawText,
        status: formData.status || "SUBMITTED",
        dateApplied: formData.dateApplied
          ? new Date(formData.dateApplied).toISOString()
          : undefined,
        roleType: (formData.roleType as "FRONTEND" | undefined) || undefined,
        importance: (formData.importance as "HIGH" | undefined) || undefined,
        sponsorshipStatus:
          (formData.sponsorshipStatus as "STATED" | undefined) || undefined,
      });
      qc.invalidateQueries({ queryKey: ["applications"] });
      handleClose();
    } catch (err: unknown) {
      const e = err as { message?: string };
      setSaveError(e?.message ?? "Failed to save. Please try again.");
    }
  }

  const activeSeason = seasons?.find((s) => s.id === formData.seasonId);
  const canProceedStep2 =
    formData.companyName.trim().length > 0 &&
    formData.positionName.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="px-6 pt-6 pb-0">
          <DialogTitle className="text-lg font-semibold">
            Log Application
          </DialogTitle>
        </DialogHeader>

        {/* Progress indicator */}
        <div className="px-6 pt-4 pb-2">
          <div className="flex items-center gap-0">
            {STEPS.map((s, i) => (
              <div key={s.num} className="flex items-center flex-1">
                <div className="flex flex-col items-center gap-1">
                  <div
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors",
                      step > s.num
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : step === s.num
                          ? "border-indigo-600 bg-white text-indigo-600"
                          : "border-slate-200 bg-white text-slate-400"
                    )}
                  >
                    {step > s.num ? <Check className="h-3.5 w-3.5" /> : s.num}
                  </div>
                  <span
                    className={cn(
                      "text-xs font-medium",
                      step === s.num ? "text-indigo-600" : "text-slate-400"
                    )}
                  >
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={cn(
                      "flex-1 h-0.5 mx-1 mb-4 transition-colors",
                      step > s.num ? "bg-indigo-600" : "bg-slate-200"
                    )}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step content */}
        <div className="px-6 pb-2 min-h-[300px]">
          {step === 1 && <Step1Input onParsed={handleParsed} />}
          {step === 2 && parsed && (
            <Step2Review
              parsed={parsed}
              duplicates={duplicates}
              formData={formData}
              onChange={setFormData}
              onCancelSponsorship={handleClose}
            />
          )}
          {step === 3 && <Step3Placeholder />}
          {step === 4 && parsed && (
            <Step4Confirm
              formData={formData}
              seasonName={activeSeason?.name}
            />
          )}
        </div>

        {saveError && (
          <p className="px-6 text-sm text-destructive">{saveError}</p>
        )}

        {/* Footer navigation */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/50 rounded-b-xl">
          <Button
            variant="outline"
            size="sm"
            onClick={step === 1 ? handleClose : handleBack}
            disabled={createApplication.isPending}
          >
            <ChevronLeft className="h-4 w-4" />
            {step === 1 ? "Cancel" : "Back"}
          </Button>

          {step < 4 ? (
            <Button
              size="sm"
              onClick={handleNext}
              disabled={step === 1 || (step === 2 && !canProceedStep2)}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              {step === 3 ? "Skip" : "Next"}
              <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={handleSave}
              disabled={createApplication.isPending}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {createApplication.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  Save Application
                </>
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
