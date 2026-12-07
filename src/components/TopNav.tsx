"use client";

import React from "react";
import { Globe2, RefreshCw, Search, Wifi, WifiOff, X } from "lucide-react";
import type { WorldRegion } from "@/types/news";

const REGIONS: WorldRegion[] = [
  "Global",
  "Africa",
  "Americas",
  "Asia-Pacific",
  "Europe",
  "Middle East",
];

interface TopNavProps {
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  onSubmitSearch: (e: React.FormEvent) => void;
  onClearSearch: () => void;
  selectedRegion: WorldRegion;
  onSelectRegion: (region: WorldRegion) => void;
  mode: "live" | "hybrid" | "fallback";
  isLoading: boolean;
  totalCount: number;
  fetchedAt: string | null;
  onRefresh: () => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

export default function TopNav({
  searchInput,
  onSearchInputChange,
  onSubmitSearch,
  onClearSearch,
  selectedRegion,
  onSelectRegion,
  mode,
  isLoading,
  totalCount,
  fetchedAt,
  onRefresh,
  searchInputRef,
}: TopNavProps) {
  const modeBadge =
    mode === "live"
      ? {
          label: "LIVE WIRE",
          className: "border-emerald-400/35 bg-emerald-500/15 text-emerald-300",
          icon: <Wifi className="h-3 w-3" />,
        }
      : mode === "hybrid"
      ? {
          label: "HYBRID WIRE",
          className: "border-sky-400/35 bg-sky-500/15 text-sky-300",
          icon: <Wifi className="h-3 w-3" />,
        }
      : {
          label: "ARCHIVE MODE",
          className: "border-amber-400/35 bg-amber-500/15 text-amber-300",
          icon: <WifiOff className="h-3 w-3" />,
        };

  const timeLabel = fetchedAt
    ? new Date(fetchedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "--:--";

  return (
    <header className="z-30 flex flex-col gap-2.5 border-b border-white/10 bg-[#060b18]/95 px-4 py-2.5 backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/15 text-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.2)]">
            <Globe2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-wider text-white uppercase">
                Globe News
              </h1>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${modeBadge.className}`}
              >
                {modeBadge.icon}
                {modeBadge.label}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Interactive 3D Geopolitical &amp; Global Wire · {totalCount} stories · Synced {timeLabel}
            </p>
          </div>
        </div>

        {/* Search & Refresh */}
        <div className="flex flex-1 items-center justify-end gap-2 max-w-xl">
          <form onSubmit={onSubmitSearch} className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchInput}
              onChange={(e) => onSearchInputChange(e.target.value)}
              placeholder="Search country, topic, or city (press /)"
              className="w-full rounded-xl border border-white/10 bg-slate-900/80 py-1.5 pl-9 pr-16 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none focus:ring-1 focus:ring-sky-400/40"
            />
            {searchInput && (
              <button
                type="button"
                onClick={onClearSearch}
                aria-label="Clear search"
                className="absolute right-14 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-sky-500/20 px-2 py-0.5 text-[11px] font-medium text-sky-300 transition hover:bg-sky-500/35"
            >
              Go
            </button>
          </form>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            title="Refresh Live Wire (R)"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-400/40 hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin text-sky-400" : ""}`} />
            <span className="hidden sm:inline">Sync</span>
          </button>
        </div>
      </div>

      {/* Region Switcher */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-slate-500">
          Theater:
        </span>
        {REGIONS.map((region) => {
          const active = selectedRegion === region;
          return (
            <button
              key={region}
              type="button"
              onClick={() => onSelectRegion(region)}
              className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? "border border-sky-400/40 bg-sky-500/20 text-sky-200 shadow-sm"
                  : "border border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-200"
              }`}
            >
              {region}
            </button>
          );
        })}
      </div>
    </header>
  );
}
