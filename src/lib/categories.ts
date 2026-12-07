import type { NewsCategory } from "@/types/news";

export const CATEGORY_META: Record<
  NewsCategory,
  {
    label: string;
    color: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  geopolitics: {
    label: "Geopolitics",
    color: "#38bdf8",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-400/30",
    dotClass: "bg-sky-400",
  },
  economy: {
    label: "Economy",
    color: "#f59e0b",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-400/30",
    dotClass: "bg-amber-400",
  },
  tech: {
    label: "Tech & Science",
    color: "#a78bfa",
    badgeClass: "bg-violet-500/15 text-violet-300 border-violet-400/30",
    dotClass: "bg-violet-400",
  },
  climate: {
    label: "Climate",
    color: "#34d399",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
    dotClass: "bg-emerald-400",
  },
  society: {
    label: "Society",
    color: "#fb7185",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-400/30",
    dotClass: "bg-rose-400",
  },
};

export function formatRelativeTime(isoString: string): string {
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return "Just now";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}
