"use client";

import React, { useMemo, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Flame,
  Globe,
  MapPin,
  Newspaper,
  X,
} from "lucide-react";
import { CATEGORY_META, formatRelativeTime } from "@/lib/categories";
import type { CountryFeature, NewsArticle, NewsCategory } from "@/types/news";

interface NewsFeedPanelProps {
  articles: NewsArticle[];
  savedArticles: NewsArticle[];
  savedIds: Set<string>;
  selectedCountry: CountryFeature | null;
  selectedCategory: NewsCategory | "all";
  isLoading: boolean;
  activeQuery: string | null;
  sourcesUsed: string[];
  onSelectCategory: (cat: NewsCategory | "all") => void;
  onClearCountry: () => void;
  onClearQuery: () => void;
  onFocusArticle: (article: NewsArticle) => void;
  onOpenArticle: (article: NewsArticle) => void;
  onToggleSave: (article: NewsArticle) => void;
  onJumpToCountryName: (countryName: string) => void;
}

type PanelTab = "wire" | "hotspots" | "saved";

export default function NewsFeedPanel({
  articles,
  savedArticles,
  savedIds,
  selectedCountry,
  selectedCategory,
  isLoading,
  activeQuery,
  sourcesUsed,
  onSelectCategory,
  onClearCountry,
  onClearQuery,
  onFocusArticle,
  onOpenArticle,
  onToggleSave,
  onJumpToCountryName,
}: NewsFeedPanelProps) {
  const [tab, setTab] = useState<PanelTab>("wire");

  const hotspots = useMemo(() => {
    const map = new Map<
      string,
      {
        countryName: string;
        countryCode: string;
        region: string;
        count: number;
        breakingCount: number;
        latestTitle: string;
      }
    >();
    for (const art of articles) {
      const existing = map.get(art.countryName);
      if (existing) {
        existing.count += 1;
        if (art.isBreaking) existing.breakingCount += 1;
      } else {
        map.set(art.countryName, {
          countryName: art.countryName,
          countryCode: art.countryCode,
          region: art.region,
          count: 1,
          breakingCount: art.isBreaking ? 1 : 0,
          latestTitle: art.title,
        });
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.count - a.count || b.breakingCount - a.breakingCount
    );
  }, [articles]);

  const displayedArticles = tab === "saved" ? savedArticles : articles;

  return (
    <aside className="flex h-full w-full flex-col border-t lg:border-t-0 lg:border-l border-white/10 bg-[#070d1b]/95 backdrop-blur-xl">
      {/* Panel Tabs */}
      <div className="flex items-center justify-between border-b border-white/10 px-3 pt-2.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTab("wire")}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition ${
              tab === "wire"
                ? "border-sky-400 text-sky-300"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Newspaper className="h-3.5 w-3.5" />
            <span>Dispatches</span>
            <span className="rounded-full bg-white/10 px-1.5 py-0.2 font-mono text-[10px] text-slate-300">
              {articles.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab("hotspots")}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition ${
              tab === "hotspots"
                ? "border-sky-400 text-sky-300"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            <span>Hotspots</span>
            <span className="rounded-full bg-white/10 px-1.5 py-0.2 font-mono text-[10px] text-slate-300">
              {hotspots.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab("saved")}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition ${
              tab === "saved"
                ? "border-sky-400 text-sky-300"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span>Saved</span>
            <span className="rounded-full bg-white/10 px-1.5 py-0.2 font-mono text-[10px] text-slate-300">
              {savedArticles.length}
            </span>
          </button>
        </div>
      </div>

      {/* Selected Country / Active Query Banner */}
      {(selectedCountry || activeQuery) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-400/20 bg-sky-500/10 px-3.5 py-2">
          <div className="flex flex-col">
            {selectedCountry && (
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold rounded bg-sky-400/20 px-1.5 py-0.5 text-sky-300">
                  {selectedCountry.iso2}
                </span>
                <span className="text-xs font-semibold text-white">
                  {selectedCountry.name}
                </span>
                <span className="text-[11px] text-slate-400">
                  · {selectedCountry.region}
                </span>
              </div>
            )}
            {activeQuery && (
              <span className="text-[11px] text-sky-200">
                Search wire: <strong className="font-semibold">&ldquo;{activeQuery}&rdquo;</strong>
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {activeQuery && (
              <button
                type="button"
                onClick={onClearQuery}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-slate-900/80 px-2 py-1 text-[11px] text-slate-300 hover:text-white"
              >
                <X className="h-3 w-3" />
                Clear query
              </button>
            )}
            {selectedCountry && (
              <button
                type="button"
                onClick={onClearCountry}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-400/30 bg-slate-900/80 px-2 py-1 text-[11px] text-sky-300 hover:bg-sky-500/20"
              >
                <Globe className="h-3 w-3" />
                Global Wire
              </button>
            )}
          </div>
        </div>
      )}

      {/* Category Filter Chips */}
      {tab === "wire" && (
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 px-3.5 py-2 no-scrollbar">
          <button
            type="button"
            onClick={() => onSelectCategory("all")}
            className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
              selectedCategory === "all"
                ? "border-sky-400/40 bg-sky-500/20 text-sky-200"
                : "border-white/10 bg-white/5 text-slate-400 hover:text-slate-200"
            }`}
          >
            All Topics
          </button>
          {(Object.keys(CATEGORY_META) as NewsCategory[]).map((cat) => {
            const meta = CATEGORY_META[cat];
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? meta.badgeClass
                    : "border-white/10 bg-white/5 text-slate-400 hover:text-slate-200"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                {meta.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Feed Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 lg:max-h-none">
        {isLoading && tab !== "saved" ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="animate-pulse rounded-xl border border-white/10 bg-slate-900/50 p-3.5 space-y-2"
              >
                <div className="flex justify-between">
                  <div className="h-4 w-20 rounded bg-white/10" />
                  <div className="h-3 w-12 rounded bg-white/10" />
                </div>
                <div className="h-4 w-full rounded bg-white/10" />
                <div className="h-4 w-4/5 rounded bg-white/10" />
                <div className="h-3 w-2/3 rounded bg-white/5" />
              </div>
            ))}
          </div>
        ) : tab === "hotspots" ? (
          hotspots.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400">
              <p className="text-xs">No active hotspots match the current filter.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {hotspots.map((spot, idx) => (
                <button
                  key={spot.countryName}
                  type="button"
                  onClick={() => {
                    onJumpToCountryName(spot.countryName);
                    setTab("wire");
                  }}
                  className="w-full rounded-xl border border-white/10 bg-slate-900/60 p-3 text-left transition hover:border-sky-400/40 hover:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-slate-500">
                        #{String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="font-mono text-[10px] rounded bg-sky-500/15 px-1.5 py-0.5 text-sky-300 border border-sky-400/20">
                        {spot.countryCode}
                      </span>
                      <span className="text-xs font-semibold text-white">
                        {spot.countryName}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {spot.breakingCount > 0 && (
                        <span className="rounded-full bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] text-rose-300 border border-rose-500/30">
                          {spot.breakingCount} live
                        </span>
                      )}
                      <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-200">
                        {spot.count} {spot.count === 1 ? "story" : "stories"}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1.5 line-clamp-1 text-[11px] text-slate-400">
                    {spot.latestTitle}
                  </p>
                </button>
              ))}
            </div>
          )
        ) : displayedArticles.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 py-14 px-6 text-center">
            <Newspaper className="h-8 w-8 text-slate-600 mb-2" />
            <p className="text-sm font-medium text-slate-300">
              {tab === "saved"
                ? "No saved dispatches yet"
                : "No dispatches found for this selection"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {tab === "saved"
                ? "Bookmark any story card to keep it in your personal briefing." 
                : "Try clearing the country or topic filter, or switch back to Global Wire."}
            </p>
          </div>
        ) : (
          displayedArticles.map((article) => {
            const meta = CATEGORY_META[article.category];
            const isSaved = savedIds.has(article.id);
            return (
              <article
                key={article.id}
                className="group rounded-xl border border-white/10 bg-slate-900/55 p-3.5 transition hover:border-sky-400/35 hover:bg-slate-900/90"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    {article.isBreaking && (
                      <span className="rounded-full border border-rose-500/35 bg-rose-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-rose-300 uppercase">
                        Breaking
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[10px] text-slate-500">
                    {formatRelativeTime(article.publishedAt)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenArticle(article)}
                  className="block text-left"
                >
                  <h3 className="text-[13px] font-semibold leading-snug text-slate-100 transition group-hover:text-sky-300">
                    {article.title}
                  </h3>
                </button>

                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                  {article.summary}
                </p>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/5 pt-2">
                  <div className="flex min-w-0 items-center gap-2 text-[11px] text-slate-400">
                    <span className="truncate font-medium text-slate-300">
                      {article.source}
                    </span>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => onJumpToCountryName(article.countryName)}
                      className="truncate font-mono text-[10px] text-sky-400 hover:underline"
                    >
                      {article.countryName}
                    </button>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onFocusArticle(article)}
                      title="Fly globe to story location"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-sky-500/15 hover:text-sky-300"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSave(article)}
                      title={isSaved ? "Remove bookmark" : "Save to briefing"}
                      className={`rounded-lg p-1.5 transition ${
                        isSaved
                          ? "text-amber-300 bg-amber-500/15"
                          : "text-slate-400 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      {isSaved ? (
                        <BookmarkCheck className="h-3.5 w-3.5" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open original source"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Footer Sources Bar */}
      {sourcesUsed.length > 0 && (
        <div className="border-t border-white/10 bg-slate-950/80 px-3.5 py-2 text-[10px] text-slate-500">
          <span className="font-mono uppercase text-slate-400">Sources: </span>
          <span className="line-clamp-1">{sourcesUsed.join(" · ")}</span>
        </div>
      )}
    </aside>
  );
}
