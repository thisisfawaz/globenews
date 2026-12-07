import { XMLParser } from "fast-xml-parser";
import { getFallbackArticles } from "@/lib/fallbackNews";
import {
  findCountryByQuery,
  inferLocationFromText,
  type LocationMatch,
} from "@/lib/geo";
import type { NewsApiResponse, NewsArticle, NewsCategory } from "@/types/news";

interface FeedDefinition {
  name: string;
  url: string;
  defaultCategory: NewsCategory;
  fallbackLocation: LocationMatch;
}

const GLOBAL_FEEDS: FeedDefinition[] = [
  {
    name: "BBC World",
    url: "https://feeds.bbci.co.uk/news/world/rss.xml",
    defaultCategory: "geopolitics",
    fallbackLocation: {
      countryName: "United Kingdom",
      countryCode: "GB",
      region: "Europe",
      lat: 51.51,
      lng: -0.13,
    },
  },
  {
    name: "BBC Business",
    url: "https://feeds.bbci.co.uk/news/business/rss.xml",
    defaultCategory: "economy",
    fallbackLocation: {
      countryName: "United Kingdom",
      countryCode: "GB",
      region: "Europe",
      lat: 51.51,
      lng: -0.13,
    },
  },
  {
    name: "BBC Tech",
    url: "https://feeds.bbci.co.uk/news/technology/rss.xml",
    defaultCategory: "tech",
    fallbackLocation: {
      countryName: "United States",
      countryCode: "US",
      region: "Americas",
      lat: 37.77,
      lng: -122.42,
    },
  },
  {
    name: "Al Jazeera",
    url: "https://www.aljazeera.com/xml/rss/all.xml",
    defaultCategory: "geopolitics",
    fallbackLocation: {
      countryName: "Qatar",
      countryCode: "QA",
      region: "Middle East",
      lat: 25.29,
      lng: 51.53,
    },
  },
  {
    name: "NPR World",
    url: "https://feeds.npr.org/1004/rss.xml",
    defaultCategory: "geopolitics",
    fallbackLocation: {
      countryName: "United States",
      countryCode: "US",
      region: "Americas",
      lat: 38.91,
      lng: -77.04,
    },
  },
  {
    name: "France 24",
    url: "https://www.france24.com/en/rss",
    defaultCategory: "geopolitics",
    fallbackLocation: {
      countryName: "France",
      countryCode: "FR",
      region: "Europe",
      lat: 48.86,
      lng: 2.35,
    },
  },
  {
    name: "DW World",
    url: "https://rss.dw.com/xml/rss-en-all",
    defaultCategory: "geopolitics",
    fallbackLocation: {
      countryName: "Germany",
      countryCode: "DE",
      region: "Europe",
      lat: 52.52,
      lng: 13.4,
    },
  },
  {
    name: "AfricaNews",
    url: "https://www.africanews.com/feed/rss",
    defaultCategory: "society",
    fallbackLocation: {
      countryName: "Nigeria",
      countryCode: "NG",
      region: "Africa",
      lat: 9.08,
      lng: 8.68,
    },
  },
  {
    name: "ABC Australia",
    url: "https://www.abc.net.au/news/feed/45910/rss.xml",
    defaultCategory: "society",
    fallbackLocation: {
      countryName: "Australia",
      countryCode: "AU",
      region: "Asia-Pacific",
      lat: -33.87,
      lng: 151.21,
    },
  },
];

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
});

interface CacheEntry {
  expiresAt: number;
  data: NewsApiResponse;
}

const responseCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 3 * 60 * 1000;

function decodeEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function stripHtml(raw: unknown): string {
  if (typeof raw !== "string") {
    if (raw && typeof raw === "object" && "#text" in raw) {
      return stripHtml((raw as { "#text": unknown })["#text"]);
    }
    return "";
  }
  const withoutTags = raw.replace(/<[^>]*>/g, " ");
  return decodeEntities(withoutTags).replace(/\s+/g, " ").trim();
}

function classifyCategory(text: string, fallback: NewsCategory): NewsCategory {
  const lower = text.toLowerCase();
  if (
    /\b(ai|artificial intelligence|chip|semiconductor|cyber|software|space|satellite|robot|quantum|tech|google|apple|microsoft|openai)\b/.test(
      lower
    )
  ) {
    return "tech";
  }
  if (
    /\b(climate|carbon|solar|wind|emissions|wildfire|flood|hurricane|drought|warming|renewable|glacier|earthquake)\b/.test(
      lower
    )
  ) {
    return "climate";
  }
  if (
    /\b(market|economy|inflation|bank|tariff|gdp|trade|oil|stock|currency|imf|bond|debt|export|finance)\b/.test(
      lower
    )
  ) {
    return "economy";
  }
  if (
    /\b(election|treaty|summit|military|ceasefire|sanctions|parliament|president|minister|diplomat|nato|un |border|security|war|conflict)\b/.test(
      lower
    )
  ) {
    return "geopolitics";
  }
  return fallback;
}

function extractImageUrl(item: Record<string, unknown>): string | undefined {
  const mediaContent = item["media:content"] as
    | Record<string, unknown>
    | Array<Record<string, unknown>>
    | undefined;
  if (Array.isArray(mediaContent) && mediaContent[0]?.["@_url"]) {
    return String(mediaContent[0]["@_url"]);
  }
  if (mediaContent && !Array.isArray(mediaContent) && mediaContent["@_url"]) {
    return String(mediaContent["@_url"]);
  }
  const thumb = item["media:thumbnail"] as Record<string, unknown> | undefined;
  if (thumb?.["@_url"]) {
    return String(thumb["@_url"]);
  }
  const enclosure = item["enclosure"] as Record<string, unknown> | undefined;
  if (enclosure?.["@_url"] && String(enclosure["@_type"] ?? "").startsWith("image")) {
    return String(enclosure["@_url"]);
  }
  return undefined;
}

function extractLink(rawLink: unknown): string {
  if (typeof rawLink === "string") return rawLink.trim();
  if (Array.isArray(rawLink)) {
    const alt = rawLink.find(
      (entry) =>
        entry &&
        typeof entry === "object" &&
        "@_href" in entry &&
        (!("@_rel" in entry) || entry["@_rel"] === "alternate")
    ) as Record<string, unknown> | undefined;
    if (alt?.["@_href"]) return String(alt["@_href"]);
    const first = rawLink[0] as Record<string, unknown> | undefined;
    if (first?.["@_href"]) return String(first["@_href"]);
  }
  if (rawLink && typeof rawLink === "object" && "@_href" in rawLink) {
    return String((rawLink as Record<string, unknown>)["@_href"]);
  }
  return "https://news.google.com";
}

function makeId(seed: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `gn-${(hash >>> 0).toString(36)}`;
}

async function fetchFeed(
  feed: FeedDefinition,
  pinnedLocation?: LocationMatch
): Promise<NewsArticle[]> {
  const res = await fetch(feed.url, {
    signal: AbortSignal.timeout(4500),
    headers: {
      "User-Agent": "GlobeNews/1.0 (+https://localhost:3000)",
      Accept: "application/rss+xml, application/xml, text/xml, application/atom+xml",
    },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${feed.name}`);
  }
  const xml = await res.text();
  const parsed = parser.parse(xml) as Record<string, unknown>;

  const rss = parsed.rss as Record<string, unknown> | undefined;
  const channel = rss?.channel as Record<string, unknown> | undefined;
  const atomFeed = parsed.feed as Record<string, unknown> | undefined;

  const rawItems = channel?.item ?? atomFeed?.entry ?? [];
  const items = (Array.isArray(rawItems) ? rawItems : [rawItems]).slice(0, 14) as Array<
    Record<string, unknown>
  >;

  const now = Date.now();
  const articles: NewsArticle[] = [];

  for (const item of items) {
    const rawTitle = stripHtml(item.title);
    if (!rawTitle) continue;

    // Google News appends " - Source Name" to titles
    let cleanTitle = rawTitle;
    let sourceName = feed.name;
    const sourceField = item.source;
    if (sourceField && typeof sourceField === "object" && "#text" in sourceField) {
      sourceName = stripHtml((sourceField as { "#text": unknown })["#text"]) || feed.name;
    } else if (typeof sourceField === "string" && sourceField.trim()) {
      sourceName = sourceField.trim();
    }
    if (feed.name.startsWith("Google News") && rawTitle.includes(" - ")) {
      const lastDash = rawTitle.lastIndexOf(" - ");
      const suffix = rawTitle.slice(lastDash + 3).trim();
      if (suffix.length > 1 && suffix.length < 45) {
        cleanTitle = rawTitle.slice(0, lastDash).trim();
        if (sourceName === feed.name) sourceName = suffix;
      }
    }

    const rawDesc = stripHtml(item.description ?? item.summary ?? item.content ?? "");
    const summary =
      rawDesc.length > 260
        ? `${rawDesc.slice(0, 257).trim()}...`
        : rawDesc || `Latest dispatch reported by ${sourceName}.`;

    const url = extractLink(item.link);
    const dateStr = String(item.pubDate ?? item.published ?? item.updated ?? "");
    const parsedDate = Date.parse(dateStr);
    const publishedMs = Number.isNaN(parsedDate) ? now : Math.min(parsedDate, now);
    const publishedAt = new Date(publishedMs).toISOString();

    const combinedText = `${cleanTitle} ${summary}`;
    const loc = pinnedLocation ?? inferLocationFromText(combinedText, feed.fallbackLocation);
    const category = classifyCategory(combinedText, feed.defaultCategory);
    const isBreaking = now - publishedMs < 2 * 60 * 60 * 1000;

    articles.push({
      id: makeId(`${cleanTitle}|${sourceName}`),
      title: cleanTitle,
      summary,
      url,
      source: sourceName,
      publishedAt,
      category,
      countryName: loc.countryName,
      countryCode: loc.countryCode,
      region: loc.region,
      lat: loc.lat,
      lng: loc.lng,
      imageUrl: extractImageUrl(item),
      isBreaking,
    });
  }

  return articles;
}

function deduplicateArticles(articles: NewsArticle[]): NewsArticle[] {
  const seen = new Set<string>();
  const out: NewsArticle[] = [];
  for (const article of articles) {
    const key = article.title.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 72);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(article);
  }
  return out.sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
  );
}

export async function fetchAggregatedNews(options: {
  country?: string | null;
  query?: string | null;
  forceRefresh?: boolean;
}): Promise<NewsApiResponse> {
  const countryQuery = options.country?.trim() || null;
  const textQuery = options.query?.trim() || null;
  const cacheKey = `${countryQuery ?? ""}|${textQuery ?? ""}`.toLowerCase();

  if (!options.forceRefresh) {
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
  }

  const countryFeature = countryQuery ? findCountryByQuery(countryQuery) : undefined;
  const pinnedLocation: LocationMatch | undefined = countryFeature
    ? {
        countryName: countryFeature.name,
        countryCode: countryFeature.iso2,
        region: countryFeature.region,
        lat: countryFeature.centroid.lat,
        lng: countryFeature.centroid.lng,
      }
    : undefined;

  const feedsToFetch: Array<{ feed: FeedDefinition; pin?: LocationMatch }> = [];

  if (countryQuery) {
    const gNewsUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
      `${countryFeature?.name ?? countryQuery} news`
    )}&hl=en-US&gl=US&ceid=US:en`;
    feedsToFetch.push({
      feed: {
        name: "Google News Wire",
        url: gNewsUrl,
        defaultCategory: "geopolitics",
        fallbackLocation: pinnedLocation ?? {
          countryName: countryQuery,
          countryCode: "GL",
          region: "Europe",
          lat: 20,
          lng: 0,
        },
      },
      pin: pinnedLocation,
    });
  }

  if (textQuery) {
    const gTopicUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
      textQuery
    )}&hl=en-US&gl=US&ceid=US:en`;
    feedsToFetch.push({
      feed: {
        name: "Google News Search",
        url: gTopicUrl,
        defaultCategory: "geopolitics",
        fallbackLocation: pinnedLocation ?? {
          countryName: "United States",
          countryCode: "US",
          region: "Americas",
          lat: 38.91,
          lng: -77.04,
        },
      },
      pin: pinnedLocation,
    });
  }

  if (!countryQuery && !textQuery) {
    for (const feed of GLOBAL_FEEDS) {
      feedsToFetch.push({ feed });
    }
  } else if (countryQuery) {
    // Also scan BBC World & Al Jazeera for matching headlines
    feedsToFetch.push({ feed: GLOBAL_FEEDS[0] }, { feed: GLOBAL_FEEDS[3] });
  }

  const settled = await Promise.allSettled(
    feedsToFetch.map(({ feed, pin }) => fetchFeed(feed, pin))
  );

  const liveArticles: NewsArticle[] = [];
  const sourcesUsed = new Set<string>();

  settled.forEach((result, idx) => {
    if (result.status === "fulfilled" && result.value.length > 0) {
      sourcesUsed.add(feedsToFetch[idx].feed.name);
      for (const art of result.value) {
        if (countryQuery && countryFeature) {
          const matchesCountry =
            art.countryCode === countryFeature.iso2 ||
            art.countryName.toLowerCase() === countryFeature.name.toLowerCase() ||
            `${art.title} ${art.summary}`
              .toLowerCase()
              .includes(countryFeature.name.toLowerCase());
          if (matchesCountry) {
            liveArticles.push({
              ...art,
              countryName: countryFeature.name,
              countryCode: countryFeature.iso2,
              region: countryFeature.region,
            });
          }
        } else {
          liveArticles.push(art);
        }
      }
    }
  });

  let finalArticles = deduplicateArticles(liveArticles);
  let mode: NewsApiResponse["mode"] = finalArticles.length > 0 ? "live" : "fallback";

  if (finalArticles.length < 6) {
    const fallback = getFallbackArticles().filter((art) => {
      if (countryQuery) {
        const target = (countryFeature?.name ?? countryQuery).toLowerCase();
        const code = countryFeature?.iso2.toLowerCase();
        return (
          art.countryName.toLowerCase() === target ||
          (code ? art.countryCode.toLowerCase() === code : false)
        );
      }
      if (textQuery) {
        const q = textQuery.toLowerCase();
        return (
          art.title.toLowerCase().includes(q) ||
          art.summary.toLowerCase().includes(q) ||
          art.countryName.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (finalArticles.length > 0 && fallback.length > 0) {
      mode = "hybrid";
      finalArticles = deduplicateArticles([...finalArticles, ...fallback]);
    } else if (finalArticles.length === 0) {
      mode = "fallback";
      finalArticles = fallback;
      sourcesUsed.add("Globe News Archive");
    }
  }

  const response: NewsApiResponse = {
    articles: finalArticles.slice(0, 60),
    mode,
    fetchedAt: new Date().toISOString(),
    sourcesUsed: Array.from(sourcesUsed),
    totalCount: finalArticles.length,
    country: countryFeature?.name ?? countryQuery,
    query: textQuery,
  };

  responseCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data: response,
  });

  return response;
}
