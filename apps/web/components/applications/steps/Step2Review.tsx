"use client";

import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SponsorshipWarningBanner } from "@/components/applications/SponsorshipWarningBanner";
import { DuplicateWarningCard } from "@/components/applications/DuplicateWarningCard";
import { seasonsApi, settingsApi } from "@/lib/api";
import type { ParsedJD, DuplicateMatch, ApplicationStatus, RoleType, ImportanceLevel, SponsorshipStatus } from "@repo/types";

export interface ReviewFormData {
  companyName: string;
  positionName: string;
  location: string;
  industry: string;
  applicationLink: string;
  roleType: RoleType | "";
  importance: ImportanceLevel | "";
  sponsorshipStatus: SponsorshipStatus | "";
  dateApplied: string;
  seasonId: string;
  status: ApplicationStatus;
  jobDescription: string;
}

interface Step2Props {
  parsed: ParsedJD;
  duplicates: DuplicateMatch[];
  formData: ReviewFormData;
  onChange: (data: ReviewFormData) => void;
  onCancelSponsorship: () => void;
}

export function Step2Review({
  parsed,
  duplicates,
  formData,
  onChange,
  onCancelSponsorship,
}: Step2Props) {
  const [showDuplicates, setShowDuplicates] = useState(duplicates.length > 0);
  const [sponsorshipWarningDismissed, setSponsorshipWarningDismissed] =
    useState(false);

  const { data: seasons } = useQuery({
    queryKey: ["seasons"],
    queryFn: seasonsApi.list,
  });

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: settingsApi.get,
  });

  const showSponsorshipWarning =
    !sponsorshipWarningDismissed &&
    parsed.requiresCitizenshipOrGreenCard &&
    settings?.requiresSponsorship;

  function set(key: keyof ReviewFormData, value: string) {
    onChange({ ...formData, [key]: value });
  }

  return (
    <div className="space-y-4">
      {/* Duplicate warning */}
      {showDuplicates && duplicates.length > 0 && (
        <DuplicateWarningCard
          matches={duplicates}
          onDismiss={() => setShowDuplicates(false)}
        />
      )}

      {/* Sponsorship warning */}
      {showSponsorshipWarning && (
        <SponsorshipWarningBanner
          sponsorshipNote={parsed.sponsorshipNote}
          onContinue={() => setSponsorshipWarningDismissed(true)}
          onCancel={onCancelSponsorship}
        />
      )}

      {/* Form fields — 2 col on desktop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="company">
            Company <span className="text-destructive">*</span>
          </Label>
          <Input
            id="company"
            value={formData.companyName}
            onChange={(e) => set("companyName", e.target.value)}
            placeholder="Stripe"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="position">
            Position <span className="text-destructive">*</span>
          </Label>
          <Input
            id="position"
            value={formData.positionName}
            onChange={(e) => set("positionName", e.target.value)}
            placeholder="Software Engineer"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="location">Location</Label>
          <Input
            id="location"
            value={formData.location}
            onChange={(e) => set("location", e.target.value)}
            placeholder="San Francisco, CA"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="industry">Industry</Label>
          <Input
            id="industry"
            value={formData.industry}
            onChange={(e) => set("industry", e.target.value)}
            placeholder="Fintech"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="link">Application Link</Label>
          <Input
            id="link"
            type="url"
            value={formData.applicationLink}
            onChange={(e) => set("applicationLink", e.target.value)}
            placeholder="https://jobs.stripe.com/..."
          />
        </div>

        <div className="space-y-1.5">
          <Label>Role Type</Label>
          <Select
            value={formData.roleType}
            onValueChange={(v) => set("roleType", v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select role type" />
            </SelectTrigger>
            <SelectContent>
              {(
                [
                  "FRONTEND",
                  "BACKEND",
                  "FULLSTACK",
                  "MOBILE",
                  "PM",
                  "AI_ML",
                  "DATA",
                  "DEVOPS",
                  "OTHER",
                ] as RoleType[]
              ).map((r) => (
                <SelectItem key={r} value={r}>
                  {r.replace("_", " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Importance</Label>
          <Select
            value={formData.importance}
            onValueChange={(v) => set("importance", v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select importance" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="HIGH">High</SelectItem>
              <SelectItem value="MEDIUM">Medium</SelectItem>
              <SelectItem value="LOW">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Sponsorship</Label>
          <Select
            value={formData.sponsorshipStatus}
            onValueChange={(v) => set("sponsorshipStatus", v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="STATED">Stated</SelectItem>
              <SelectItem value="NOT_STATED">Not stated</SelectItem>
              <SelectItem value="UNCLEAR">Unclear</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="date">Date Applied</Label>
          <Input
            id="date"
            type="date"
            value={formData.dateApplied}
            onChange={(e) => set("dateApplied", e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Season</Label>
          <Select
            value={formData.seasonId}
            onValueChange={(v) => set("seasonId", v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select season" />
            </SelectTrigger>
            <SelectContent>
              {seasons?.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
