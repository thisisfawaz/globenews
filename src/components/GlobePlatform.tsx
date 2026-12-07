"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Activity, Layers } from "lucide-react";
import ArticleModal from "@/components/ArticleModal";
import BreakingTicker from "@/components/BreakingTicker";
import GlobeCanvas from "@/components/GlobeCanvas";
import NewsFeedPanel from "@/components/NewsFeedPanel";
import TopNav from "@/components/TopNav";
import { CATEGORY_META } from "@/lib/categories";
import {
  findCountryByQuery,
  getCountryFeatures,
  REGION_VIEWPORTS,
} from "@/lib/geo";
import type {
  CountryFeature,
  NewsApiResponse,
  NewsArc,
  NewsArticle,
  NewsCategory,
  WorldRegion,
} from "@/types/news";

const STORAGE_KEY = "globe-news-saved-v1";
const EMPTY_SAVED: NewsArticle[] = [];
let cachedSavedRaw: string | null = null;
let cachedSavedList: NewsArticle[] = EMPTY_SAVED;
const savedListeners = new Set<() => void>();

function subscribeSaved(listener: () => void) {
  savedListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    savedListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSavedSnapshot(): NewsArticle[] {
  if (typeof window === "undefined") return EMPTY_SAVED;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedSavedRaw) return cachedSavedList;
    cachedSavedRaw = raw;
    if (!raw) {
      cachedSavedList = EMPTY_SAVED;
      return cachedSavedList;
    }
    const parsed = JSON.parse(raw) as NewsArticle[];
    cachedSavedList = Array.isArray(parsed) ? parsed : EMPTY_SAVED;
    return cachedSavedList;
  } catch {
    return EMPTY_SAVED;
  }
}

function getServerSavedSnapshot(): NewsArticle[] {
  return EMPTY_SAVED;
}

export default function GlobePlatform() {
  const countries = useMemo(() => getCountryFeatures(), []);

  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [mode, setMode] = useState<"live" | "hybrid" | "fallback">("live");
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [sourcesUsed, setSourcesUsed] = useState<string[]>([]);

  const [selectedCountry, setSelectedCountry] = useState<CountryFeature | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<WorldRegion>("Global");
  const [selectedCategory, setSelectedCategory] = useState<NewsCategory | "all">("all");
  const [searchInput, setSearchInput] = useState<string>("");
  const [activeQuery, setActiveQuery] = useState<string | null>(null);
  const [refreshSeq, setRefreshSeq] = useState<number>(0);
  const [loadedKey, setLoadedKey] = useState<string>("");

  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);
  const [modalArticle, setModalArticle] = useState<NewsArticle | null>(null);
  const savedArticles = useSyncExternalStore(
    subscribeSaved,
    getSavedSnapshot,
    getServerSavedSnapshot
  );

  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [showArcs, setShowArcs] = useState<boolean>(true);
  const [showRings, setShowRings] = useState<boolean>(true);
  const [targetViewport, setTargetViewport] = useState({
    lat: 20,
    lng: 12,
    altitude: 2.25,
    seq: 0,
  });

  const searchInputRef = useRef<HTMLInputElement>(null);

  const savedIds = useMemo(
    () => new Set(savedArticles.map((a) => a.id)),
    [savedArticles]
  );

  const toggleSave = useCallback((article: NewsArticle) => {
    const current = getSavedSnapshot();
    const exists = current.some((a) => a.id === article.id);
    const next = exists
      ? current.filter((a) => a.id !== article.id)
      : [article, ...current];
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(STORAGE_KEY, serialized);
      cachedSavedRaw = serialized;
      cachedSavedList = next;
    } catch {
      // Ignore storage errors
    }
    savedListeners.forEach((fn) => fn());
  }, []);

  const flyTo = useCallback((lat: number, lng: number, altitude: number) => {
    setTargetViewport((prev) => ({
      lat,
      lng,
      altitude,
      seq: prev.seq + 1,
    }));
  }, []);

  const requestKey = `${selectedCountry?.name ?? ""}|${activeQuery ?? ""}|${refreshSeq}`;
  const isLoading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (selectedCountry?.name) params.set("country", selectedCountry.name);
    if (activeQuery) params.set("q", activeQuery);
    if (refreshSeq > 0) params.set("refresh", "1");

    fetch(`/api/news?${params.toString()}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`API error ${res.status}`);
        return res.json() as Promise<NewsApiResponse>;
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        setArticles(data.articles);
        setMode(data.mode);
        setFetchedAt(data.fetchedAt);
        setSourcesUsed(data.sourcesUsed);
        setLoadedKey(requestKey);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error("Failed loading news:", err);
        setLoadedKey(requestKey);
      });

    return () => controller.abort();
  }, [requestKey, selectedCountry, activeQuery, refreshSeq]);

  // Client-side region + category + search refinement
  const filteredArticles = useMemo(() => {
    return articles.filter((art) => {
      if (selectedCategory !== "all" && art.category !== selectedCategory) {
        return false;
      }
      if (selectedRegion !== "Global" && !selectedCountry && art.region !== selectedRegion) {
        return false;
      }
      return true;
    });
  }, [articles, selectedCategory, selectedRegion, selectedCountry]);

  // Compute animated great-circle arcs between news hubs
  const newsArcs: NewsArc[] = useMemo(() => {
    if (filteredArticles.length < 2) return [];
    const anchor = selectedCountry
      ? {
          lat: selectedCountry.centroid.lat,
          lng: selectedCountry.centroid.lng,
          name: selectedCountry.name,
        }
      : {
          lat: filteredArticles[0].lat,
          lng: filteredArticles[0].lng,
          name: filteredArticles[0].countryName,
        };

    const arcs: NewsArc[] = [];
    const seenTargets = new Set<string>();
    for (const art of filteredArticles) {
      if (art.countryName === anchor.name) continue;
      if (seenTargets.has(art.countryName)) continue;
      seenTargets.add(art.countryName);
      const color = CATEGORY_META[art.category].color;
      arcs.push({
        id: `arc-${anchor.name}-${art.id}`,
        startLat: anchor.lat,
        startLng: anchor.lng,
        endLat: art.lat,
        endLng: art.lng,
        color: ["rgba(56, 189, 248, 0.75)", color],
        label: art.title,
        sourceCountry: anchor.name,
        targetCountry: art.countryName,
      });
      if (arcs.length >= 12) break;
    }
    return arcs;
  }, [filteredArticles, selectedCountry]);

  const handleSelectCountry = useCallback(
    (country: CountryFeature) => {
      setSelectedCountry(country);
      setSelectedRegion(country.region);
      setAutoRotate(false);
      flyTo(country.centroid.lat, country.centroid.lng, 1.35);
    },
    [flyTo]
  );

  const handleJumpToCountryName = useCallback(
    (countryName: string) => {
      const match = findCountryByQuery(countryName);
      if (match) {
        handleSelectCountry(match);
      }
    },
    [handleSelectCountry]
  );

  const handleSelectRegion = useCallback(
    (region: WorldRegion) => {
      setSelectedRegion(region);
      setSelectedCountry(null);
      const vp = REGION_VIEWPORTS[region];
      flyTo(vp.lat, vp.lng, vp.altitude);
      if (region === "Global") {
        setAutoRotate(true);
      } else {
        setAutoRotate(false);
      }
    },
    [flyTo]
  );

  const handleResetView = useCallback(() => {
    setSelectedCountry(null);
    setSelectedRegion("Global");
    setSelectedArticle(null);
    setAutoRotate(true);
    const vp = REGION_VIEWPORTS.Global;
    flyTo(vp.lat, vp.lng, vp.altitude);
  }, [flyTo]);

  const handleZoom = useCallback((delta: number) => {
    setTargetViewport((prev) => ({
      ...prev,
      altitude: Math.min(3.4, Math.max(0.65, prev.altitude + delta)),
      seq: prev.seq + 1,
    }));
  }, []);

  const handleFocusArticle = useCallback(
    (article: NewsArticle) => {
      setSelectedArticle(article);
      setAutoRotate(false);
      flyTo(article.lat, article.lng, 1.25);
    },
    [flyTo]
  );

  const handleSubmitSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = searchInput.trim();
      if (!trimmed) {
        setActiveQuery(null);
        return;
      }
      const countryMatch = findCountryByQuery(trimmed);
      if (countryMatch) {
        setActiveQuery(null);
        handleSelectCountry(countryMatch);
      } else {
        setSelectedCountry(null);
        setActiveQuery(trimmed);
      }
    },
    [searchInput, handleSelectCountry]
  );

  const handleClearSearch = useCallback(() => {
    setSearchInput("");
    setActiveQuery(null);
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshSeq((n) => n + 1);
  }, []);

  // Keyboard shortcuts: / focus search, Esc close modal/reset, R refresh
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";

      if (e.key === "/" && !inInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        if (modalArticle) {
          setModalArticle(null);
        } else if (selectedCountry) {
          handleResetView();
        }
      } else if ((e.key === "r" || e.key === "R") && !inInput && !e.metaKey && !e.ctrlKey) {
        handleRefresh();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalArticle, selectedCountry, handleResetView, handleRefresh]);

  const relatedForModal = useMemo(() => {
    if (!modalArticle) return [];
    return articles.filter(
      (a) => a.id !== modalArticle.id && a.region === modalArticle.region
    );
  }, [articles, modalArticle]);

  const activeCountriesCount = useMemo(() => {
    return new Set(filteredArticles.map((a) => a.countryName)).size;
  }, [filteredArticles]);

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#050914] text-slate-100 lg:h-dvh lg:overflow-hidden">
      <TopNav
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        onSubmitSearch={handleSubmitSearch}
        onClearSearch={handleClearSearch}
        selectedRegion={selectedRegion}
        onSelectRegion={handleSelectRegion}
        mode={mode}
        isLoading={isLoading}
        totalCount={filteredArticles.length}
        fetchedAt={fetchedAt}
        onRefresh={handleRefresh}
        searchInputRef={searchInputRef}
      />

      <BreakingTicker
        articles={filteredArticles}
        onSelectArticle={(art) => {
          handleFocusArticle(art);
          setModalArticle(art);
        }}
      />

      {/* Main Workspace: 3D Globe + Right Intelligence Feed */}
      <main className="relative flex flex-1 flex-col lg:flex-row min-h-0 lg:overflow-hidden">
        {/* 3D Globe Viewport */}
        <section className="relative aspect-square w-full lg:aspect-auto lg:h-full lg:flex-1 min-w-0 shrink-0">
          {/* Floating Telemetry Overview Card */}
          <div className="pointer-events-none absolute top-4 left-4 z-10 hidden sm:flex flex-col gap-1.5 rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 backdrop-blur-md">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-200">
              <Activity className="h-3.5 w-3.5 text-sky-400" />
              <span>Global Telemetry</span>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px] text-slate-400">
              <span>
                <strong className="text-white">{filteredArticles.length}</strong> stories
              </span>
              <span>·</span>
              <span>
                <strong className="text-sky-300">{activeCountriesCount}</strong> nations
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Layers className="h-3 w-3 text-emerald-400" />
                {countries.length} regions
              </span>
            </div>
          </div>

          <GlobeCanvas
            countries={countries}
            articles={filteredArticles}
            arcs={newsArcs}
            selectedCountry={selectedCountry}
            selectedArticle={selectedArticle}
            targetViewport={targetViewport}
            autoRotate={autoRotate}
            showArcs={showArcs}
            showRings={showRings}
            onToggleAutoRotate={() => setAutoRotate((v) => !v)}
            onToggleArcs={() => setShowArcs((v) => !v)}
            onToggleRings={() => setShowRings((v) => !v)}
            onZoom={handleZoom}
            onResetView={handleResetView}
            onSelectCountry={handleSelectCountry}
            onSelectArticle={(art) => {
              handleFocusArticle(art);
              setModalArticle(art);
            }}
          />
        </section>

        {/* Right Feed Drawer */}
        <section className="h-auto lg:h-full lg:w-[430px] xl:w-[470px] shrink-0 min-h-0">
          <NewsFeedPanel
            articles={filteredArticles}
            savedArticles={savedArticles}
            savedIds={savedIds}
            selectedCountry={selectedCountry}
            selectedCategory={selectedCategory}
            isLoading={isLoading}
            activeQuery={activeQuery}
            sourcesUsed={sourcesUsed}
            onSelectCategory={setSelectedCategory}
            onClearCountry={handleResetView}
            onClearQuery={handleClearSearch}
            onFocusArticle={handleFocusArticle}
            onOpenArticle={(art) => {
              handleFocusArticle(art);
              setModalArticle(art);
            }}
            onToggleSave={toggleSave}
            onJumpToCountryName={handleJumpToCountryName}
          />
        </section>
      </main>

      <ArticleModal
        article={modalArticle}
        relatedArticles={relatedForModal}
        isSaved={modalArticle ? savedIds.has(modalArticle.id) : false}
        onClose={() => setModalArticle(null)}
        onFocusOnGlobe={handleFocusArticle}
        onToggleSave={toggleSave}
        onSelectArticle={(art) => {
          handleFocusArticle(art);
          setModalArticle(art);
        }}
      />
    </div>
  );
}
