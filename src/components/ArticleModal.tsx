"use client";

import React from "react";
import {
  Bookmark,
  BookmarkCheck,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  X,
} from "lucide-react";
import { CATEGORY_META, formatRelativeTime } from "@/lib/categories";
import type { NewsArticle } from "@/types/news";

interface ArticleModalProps {
  article: NewsArticle | null;
  relatedArticles: NewsArticle[];
  isSaved: boolean;
  onClose: () => void;
  onFocusOnGlobe: (article: NewsArticle) => void;
  onToggleSave: (article: NewsArticle) => void;
  onSelectArticle: (article: NewsArticle) => void;
}

export default function ArticleModal({
  article,
  relatedArticles,
  isSaved,
  onClose,
  onFocusOnGlobe,
  onToggleSave,
  onSelectArticle,
}: ArticleModalProps) {
  if (!article) return null;
  const meta = CATEGORY_META[article.category];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0a1224] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
              {meta.label}
            </span>
            <span className="font-mono text-[11px] text-sky-300">
              {article.countryName} ({article.countryCode})
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
              <Clock className="h-3 w-3" />
              {formatRelativeTime(article.publishedAt)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-5 space-y-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              {article.source} · {article.region}
            </p>
            <h2 className="mt-1.5 text-lg sm:text-xl font-bold leading-snug text-white">
              {article.title}
            </h2>
          </div>

          <div className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
            <p className="text-sm leading-relaxed text-slate-200">
              {article.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/60 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <MapPin className="h-4 w-4 text-sky-400" />
              <span>Telemetry Coordinates:</span>
              <code className="font-mono text-sky-300">
                {article.lat.toFixed(2)}° N, {article.lng.toFixed(2)}° E
              </code>
            </div>
            <span className="font-mono text-[11px] text-slate-500">
              {new Date(article.publishedAt).toUTCString()}
            </span>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                onFocusOnGlobe(article);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/20 px-3.5 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/30"
            >
              <Globe className="h-4 w-4" />
              Fly Globe to Location
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(article)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                isSaved
                  ? "border-amber-400/40 bg-amber-500/20 text-amber-200"
                  : "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
              }`}
            >
              {isSaved ? (
                <BookmarkCheck className="h-4 w-4" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
              {isSaved ? "Saved in Briefing" : "Save Story"}
            </button>

            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-100"
            >
              Read Full Dispatch
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {/* Related Regional Dispatches */}
          {relatedArticles.length > 0 && (
            <div className="border-t border-white/10 pt-4">
              <h3 className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Related in {article.region}
              </h3>
              <div className="space-y-2">
                {relatedArticles.slice(0, 3).map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectArticle(rel)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-900/50 px-3.5 py-2.5 text-left transition hover:border-sky-400/35 hover:bg-slate-900"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-slate-200">
                        {rel.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {rel.countryName} · {rel.source}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-slate-500">
                      {formatRelativeTime(rel.publishedAt)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
