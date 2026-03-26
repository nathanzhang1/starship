"use client";

import { useState, useMemo } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
} from "@tanstack/react-table";
import { format } from "date-fns";
import { ArrowUpDown, ArrowUp, ArrowDown, Pencil, Trash2, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { StatusBadge } from "./StatusBadge";
import { ImportanceBadge } from "./ImportanceBadge";
import { SponsorshipIcon } from "./SponsorshipIcon";
import { cn } from "@/lib/utils";
import type { Application } from "@repo/types";

const ROLE_LABELS: Record<string, string> = {
  FRONTEND: "Frontend",
  BACKEND: "Backend",
  FULLSTACK: "Full Stack",
  MOBILE: "Mobile",
  PM: "PM",
  AI_ML: "AI/ML",
  DATA: "Data",
  DEVOPS: "DevOps",
  OTHER: "Other",
};

interface ApplicationTableProps {
  data: Application[];
  onEdit: (app: Application) => void;
  onDelete: (id: string) => void;
  isDeleting: boolean;
}

const columnHelper = createColumnHelper<Application>();

export function ApplicationTable({
  data,
  onEdit,
  onDelete,
  isDeleting,
}: ApplicationTableProps) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: "dateApplied", desc: true },
  ]);
  const [deleteTarget, setDeleteTarget] = useState<Application | null>(null);

  const columns = useMemo(
    () => [
      columnHelper.accessor("companyName", {
        header: ({ column }) => (
          <SortHeader label="Company" column={column} />
        ),
        cell: (info) => (
          <span className="font-medium text-slate-900">{info.getValue()}</span>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor("positionName", {
        header: ({ column }) => (
          <SortHeader label="Position" column={column} />
        ),
        cell: (info) => (
          <span className="text-slate-700 max-w-[200px] truncate block">
            {info.getValue()}
          </span>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor("roleType", {
        header: "Role",
        cell: (info) => {
          const v = info.getValue();
          if (!v) return <span className="text-slate-300">—</span>;
          return (
            <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              {ROLE_LABELS[v] ?? v}
            </span>
          );
        },
        enableSorting: false,
      }),
      columnHelper.accessor("location", {
        header: "Location",
        cell: (info) => (
          <span className="text-sm text-slate-500 truncate max-w-[120px] block">
            {info.getValue() ?? "—"}
          </span>
        ),
        enableSorting: false,
      }),
      columnHelper.accessor("dateApplied", {
        header: ({ column }) => (
          <SortHeader label="Applied" column={column} />
        ),
        cell: (info) => (
          <span className="text-sm text-slate-500">
            {format(new Date(info.getValue()), "MMM d, yyyy")}
          </span>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor("status", {
        header: ({ column }) => (
          <SortHeader label="Status" column={column} />
        ),
        cell: (info) => <StatusBadge status={info.getValue()} />,
        enableSorting: true,
      }),
      columnHelper.accessor("importance", {
        header: "Priority",
        cell: (info) => <ImportanceBadge importance={info.getValue() ?? null} />,
        enableSorting: false,
      }),
      columnHelper.accessor("sponsorshipStatus", {
        header: "Visa",
        cell: (info) => <SponsorshipIcon status={info.getValue() ?? null} />,
        enableSorting: false,
      }),
      columnHelper.display({
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex items-center gap-1 justify-end">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-slate-400 hover:text-slate-700"
              onClick={() => onEdit(row.original)}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-slate-400 hover:text-destructive"
              onClick={() => setDeleteTarget(row.original)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
      }),
    ],
    [onEdit]
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualFiltering: true,
    manualSorting: false,
  });

  return (
    <>
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="border-b border-slate-100 bg-slate-50">
                  {hg.headers.map((header) => (
                    <th
                      key={header.id}
                      className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap"
                    >
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-slate-100">
              {table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-slate-50/70 transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3">
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete confirm dialog */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete application?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove{" "}
              <span className="font-semibold">
                {deleteTarget?.companyName} — {deleteTarget?.positionName}
              </span>{" "}
              from your tracker. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleteTarget) {
                  onDelete(deleteTarget.id);
                  setDeleteTarget(null);
                }
              }}
              disabled={isDeleting}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ─── Sort header component ────────────────────────────────────────────────────

function SortHeader({
  label,
  column,
}: {
  label: string;
  column: { getIsSorted: () => false | "asc" | "desc"; toggleSorting: (desc?: boolean) => void; getCanSort: () => boolean };
}) {
  const sorted = column.getIsSorted();
  return (
    <button
      onClick={() => column.toggleSorting(sorted === "asc")}
      className={cn(
        "flex items-center gap-1 text-xs font-semibold uppercase tracking-wide transition-colors",
        sorted ? "text-indigo-600" : "text-slate-500 hover:text-slate-700"
      )}
    >
      {label}
      {sorted === "asc" ? (
        <ArrowUp className="h-3 w-3" />
      ) : sorted === "desc" ? (
        <ArrowDown className="h-3 w-3" />
      ) : (
        <ArrowUpDown className="h-3 w-3 opacity-40" />
      )}
    </button>
  );
}
