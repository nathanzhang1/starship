import { Suspense } from "react";
import { ApplicationsClient } from "./ApplicationsClient";
import { ApplicationTableSkeleton } from "@/components/applications/ApplicationTableSkeleton";

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<ApplicationsPageSkeleton />}>
      <ApplicationsClient />
    </Suspense>
  );
}

function ApplicationsPageSkeleton() {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="h-7 w-32 rounded-md bg-slate-200 animate-pulse" />
        <div className="h-9 w-36 rounded-md bg-slate-200 animate-pulse" />
      </div>
      <div className="h-20 rounded-xl border border-slate-200 bg-white animate-pulse" />
      <ApplicationTableSkeleton />
    </div>
  );
}
