"use client";

import React, { useEffect, useState } from "react";
import { ChevronRight, Radio } from "lucide-react";
import { formatRelativeTime } from "@/lib/categories";
import type { NewsArticle } from "@/types/news";

interface BreakingTickerProps {
  articles: NewsArticle[];
  onSelectArticle: (article: NewsArticle) => void;
}

export default function BreakingTicker({
  articles,
  onSelectArticle,
}: BreakingTickerProps) {
  const tickerItems = articles.slice(0, 8);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (tickerItems.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % tickerItems.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [tickerItems.length, paused]);

  if (tickerItems.length === 0) return null;
  const current = tickerItems[index % tickerItems.length];
  if (!current) return null;

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="z-20 flex items-center justify-between gap-3 border-b border-white/10 bg-slate-950/90 px-4 py-1.5 text-xs"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-rose-300 border border-rose-500/30">
          <Radio className="h-3 w-3 animate-pulse" />
          WIRE
        </span>
        <button
          type="button"
          onClick={() => onSelectArticle(current)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left transition hover:text-sky-300"
        >
          <span className="shrink-0 font-mono text-[11px] font-semibold text-sky-400">
            [{current.countryName}]
          </span>
          <span className="truncate font-medium text-slate-200">{current.title}</span>
          <span className="hidden md:inline shrink-0 font-mono text-[11px] text-slate-500">
            · {current.source} · {formatRelativeTime(current.publishedAt)}
          </span>
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <span className="hidden sm:inline font-mono text-[10px] text-slate-500">
          {(index % tickerItems.length) + 1}/{tickerItems.length}
        </span>
        <button
          type="button"
          onClick={() => setIndex((prev) => (prev + 1) % tickerItems.length)}
          title="Next headline"
          className="rounded-md border border-white/10 p-0.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
