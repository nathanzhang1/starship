"use client";

import { useCallback } from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import type { ApplicationStatus, RoleType, ImportanceLevel } from "@repo/types";

const ALL_STATUSES: ApplicationStatus[] = [
  "SUBMITTED",
  "OA",
  "PHONE_SCREEN",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
  "GHOSTED",
];

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  SUBMITTED: "Submitted",
  OA: "OA",
  PHONE_SCREEN: "Phone Screen",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
  GHOSTED: "Ghosted",
};

export interface FilterState {
  search: string;
  status: ApplicationStatus[];
  roleType: RoleType[];
  importance: ImportanceLevel | "";
  sponsorship: string;
  dateFrom: string;
  dateTo: string;
}

interface ApplicationFiltersProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
}

export function ApplicationFilters({
  filters,
  onChange,
}: ApplicationFiltersProps) {
  const set = useCallback(
    (key: keyof FilterState, value: unknown) => {
      onChange({ ...filters, [key]: value });
    },
    [filters, onChange]
  );

  function toggleStatus(status: ApplicationStatus) {
    const current = filters.status;
    const next = current.includes(status)
      ? current.filter((s) => s !== status)
      : [...current, status];
    set("status", next);
  }

  const hasActiveFilters =
    filters.search ||
    filters.status.length > 0 ||
    filters.roleType.length > 0 ||
    filters.importance ||
    filters.sponsorship ||
    filters.dateFrom ||
    filters.dateTo;

  function clearAll() {
    onChange({
      search: "",
      status: [],
      roleType: [],
      importance: "",
      sponsorship: "",
      dateFrom: "",
      dateTo: "",
    });
  }

  return (
    <div className="space-y-3">
      {/* Row 1: Search + quick status pills */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="Search company or position…"
          value={filters.search}
          onChange={(e) => set("search", e.target.value)}
          className="h-8 w-52 text-sm"
        />

        <div className="flex flex-wrap gap-1">
          {ALL_STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => toggleStatus(s)}
              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                filters.status.includes(s)
                  ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              {STATUS_LABELS[s]}
            </button>
          ))}
        </div>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAll}
            className="h-7 gap-1 text-xs text-slate-500 hover:text-slate-700"
          >
            <X className="h-3 w-3" />
            Clear filters
          </Button>
        )}
      </div>

      {/* Row 2: Secondary filters */}
      <div className="flex flex-wrap gap-2">
        <Select
          value={filters.importance || "all"}
          onValueChange={(v) => set("importance", v === "all" ? "" : v)}
        >
          <SelectTrigger className="h-8 w-36 text-xs">
            <SelectValue placeholder="Importance" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All importance</SelectItem>
            <SelectItem value="HIGH">High</SelectItem>
            <SelectItem value="MEDIUM">Medium</SelectItem>
            <SelectItem value="LOW">Low</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.sponsorship || "all"}
          onValueChange={(v) => set("sponsorship", v === "all" ? "" : v)}
        >
          <SelectTrigger className="h-8 w-40 text-xs">
            <SelectValue placeholder="Sponsorship" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sponsorship</SelectItem>
            <SelectItem value="STATED">Stated</SelectItem>
            <SelectItem value="NOT_STATED">Not stated</SelectItem>
            <SelectItem value="UNCLEAR">Unclear</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">From</span>
          <Input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => set("dateFrom", e.target.value)}
            className="h-8 w-36 text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">To</span>
          <Input
            type="date"
            value={filters.dateTo}
            onChange={(e) => set("dateTo", e.target.value)}
            className="h-8 w-36 text-xs"
          />
        </div>
      </div>
    </div>
  );
}
