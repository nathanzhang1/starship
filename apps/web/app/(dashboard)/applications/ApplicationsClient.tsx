"use client";

import { useState, useCallback } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { Plus, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApplicationTable } from "@/components/applications/ApplicationTable";
import { ApplicationFilters, type FilterState } from "@/components/applications/ApplicationFilters";
import { ApplicationTableSkeleton } from "@/components/applications/ApplicationTableSkeleton";
import { LogApplicationModal } from "@/components/applications/LogApplicationModal";
import { useApplications, useDeleteApplication } from "@/hooks/useApplications";
import { useSeasonStore } from "@/lib/store";
import type { Application, ApplicationStatus } from "@repo/types";

const DEFAULT_FILTERS: FilterState = {
  search: "",
  status: [],
  roleType: [],
  importance: "",
  sponsorship: "",
  dateFrom: "",
  dateTo: "",
};

function parseFiltersFromParams(params: URLSearchParams): FilterState {
  return {
    search: params.get("search") ?? "",
    status: params.get("status")
      ? (params.get("status")!.split(",") as ApplicationStatus[])
      : [],
    roleType: [],
    importance: (params.get("importance") as FilterState["importance"]) ?? "",
    sponsorship: params.get("sponsorship") ?? "",
    dateFrom: params.get("dateFrom") ?? "",
    dateTo: params.get("dateTo") ?? "",
  };
}

export function ApplicationsClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { activeSeason } = useSeasonStore();

  const [filters, setFilters] = useState<FilterState>(() =>
    parseFiltersFromParams(searchParams)
  );
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Application | null>(null);

  const updateURL = useCallback(
    (f: FilterState) => {
      const params = new URLSearchParams();
      if (f.search) params.set("search", f.search);
      if (f.status.length) params.set("status", f.status.join(","));
      if (f.importance) params.set("importance", f.importance);
      if (f.sponsorship) params.set("sponsorship", f.sponsorship);
      if (f.dateFrom) params.set("dateFrom", f.dateFrom);
      if (f.dateTo) params.set("dateTo", f.dateTo);
      const qs = params.toString();
      router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
    },
    [router, pathname]
  );

  function handleFiltersChange(f: FilterState) {
    setFilters(f);
    updateURL(f);
  }

  const { data, isLoading } = useApplications({
    seasonId: activeSeason?.id,
    search: filters.search || undefined,
    status: filters.status.length ? filters.status : undefined,
    importance: (filters.importance as "HIGH" | undefined) || undefined,
    sponsorship: (filters.sponsorship as import("@repo/types").SponsorshipStatus) || undefined,
    dateFrom: filters.dateFrom || undefined,
    dateTo: filters.dateTo || undefined,
    sortBy: "dateApplied",
    sortDir: "desc",
    limit: 100,
  });

  const deleteApp = useDeleteApplication();

  const applications = data?.data ?? [];
  const total = data?.total ?? 0;
  const hasFilters =
    filters.search.length > 0 || filters.status.length > 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Applications</h1>
          {!isLoading && (
            <p className="text-sm text-slate-500 mt-0.5">
              {total} application{total !== 1 ? "s" : ""}
              {activeSeason ? ` in ${activeSeason.name}` : ""}
            </p>
          )}
        </div>
        <Button
          onClick={() => setLogModalOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 gap-2"
        >
          <Plus className="h-4 w-4" />
          Log Application
        </Button>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <ApplicationFilters filters={filters} onChange={handleFiltersChange} />
      </div>

      {/* Table */}
      {isLoading ? (
        <ApplicationTableSkeleton />
      ) : applications.length === 0 ? (
        <EmptyState onLog={() => setLogModalOpen(true)} hasFilters={hasFilters} />
      ) : (
        <ApplicationTable
          data={applications}
          onEdit={(app) => setEditTarget(app)}
          onDelete={(id) => deleteApp.mutate(id)}
          isDeleting={deleteApp.isPending}
        />
      )}

      {/* Log modal */}
      <LogApplicationModal
        open={logModalOpen}
        onOpenChange={setLogModalOpen}
      />
    </div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyState({
  onLog,
  hasFilters,
}: {
  onLog: () => void;
  hasFilters: boolean;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-white py-20 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
        <Briefcase className="h-7 w-7 text-slate-400" />
      </div>
      <h3 className="text-base font-semibold text-slate-800 mb-1">
        {hasFilters ? "No matching applications" : "No applications yet"}
      </h3>
      <p className="text-sm text-slate-500 mb-5 max-w-xs">
        {hasFilters
          ? "Try adjusting your filters to see more results."
          : "Paste a job description to log your first application — the AI handles the rest."}
      </p>
      {!hasFilters && (
        <Button
          onClick={onLog}
          className="bg-indigo-600 hover:bg-indigo-700 gap-2"
        >
          <Plus className="h-4 w-4" />
          Log your first application
        </Button>
      )}
    </div>
  );
}
