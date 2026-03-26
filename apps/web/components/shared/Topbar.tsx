"use client";

import { useEffect } from "react";
import { signOut, useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { seasonsApi } from "@/lib/api";
import { useSeasonStore } from "@/lib/store";
import type { Season } from "@repo/types";

export function Topbar() {
  const { data: session } = useSession();
  const { activeSeason, setActiveSeason } = useSeasonStore();

  const { data: seasons } = useQuery({
    queryKey: ["seasons"],
    queryFn: () => seasonsApi.list(),
    enabled: !!session,
  });

  // Auto-select active season on first load
  useEffect(() => {
    if (seasons && seasons.length > 0 && !activeSeason) {
      const active = seasons.find((s: Season) => s.isActive) ?? seasons[0];
      setActiveSeason(active);
    }
  }, [seasons, activeSeason, setActiveSeason]);

  const userName = session?.user?.name ?? session?.user?.email ?? "User";
  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="fixed top-0 left-60 right-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/90 backdrop-blur-sm px-6">
      {/* Season selector */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
          Season
        </span>
        <Select
          value={activeSeason?.id ?? ""}
          onValueChange={(id) => {
            const season = seasons?.find((s: Season) => s.id === id);
            if (season) setActiveSeason(season);
          }}
        >
          <SelectTrigger className="h-8 w-52 border-slate-200 text-sm">
            <SelectValue placeholder="Select season…" />
          </SelectTrigger>
          <SelectContent>
            {seasons?.map((season: Season) => (
              <SelectItem key={season.id} value={season.id}>
                <span className="flex items-center gap-2">
                  {season.isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  )}
                  {season.name}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* User menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="flex items-center gap-2 h-8 px-2 text-slate-700 hover:bg-slate-100"
          >
            <Avatar className="h-7 w-7">
              <AvatarFallback className="bg-indigo-100 text-indigo-700 text-xs font-semibold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm font-medium hidden sm:block truncate max-w-[120px]">
              {userName}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel className="font-normal">
            <p className="text-xs text-muted-foreground truncate">
              {session?.user?.email}
            </p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="cursor-pointer text-destructive focus:text-destructive"
            onClick={() => signOut({ callbackUrl: "/login" })}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
