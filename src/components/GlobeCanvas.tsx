"use client";

import dynamic from "next/dynamic";
import React, { useEffect, useRef, useState } from "react";
import {
  Compass,
  GitBranch,
  Pause,
  Play,
  Radio,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { CATEGORY_META } from "@/lib/categories";
import type { CountryFeature, NewsArc, NewsArticle, NewsCategory } from "@/types/news";

const GlobeInner = dynamic(() => import("@/components/GlobeInner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-slate-400">
      <div className="h-12 w-12 animate-spin rounded-full border-2 border-sky-400/20 border-t-sky-400" />
      <p className="font-mono text-xs tracking-widest uppercase text-sky-300/80">
        Initializing 3D Telemetry Globe...
      </p>
    </div>
  ),
});

interface GlobeCanvasProps {
  countries: CountryFeature[];
  articles: NewsArticle[];
  arcs: NewsArc[];
  selectedCountry: CountryFeature | null;
  selectedArticle: NewsArticle | null;
  targetViewport: { lat: number; lng: number; altitude: number; seq: number };
  autoRotate: boolean;
  showArcs: boolean;
  showRings: boolean;
  onToggleAutoRotate: () => void;
  onToggleArcs: () => void;
  onToggleRings: () => void;
  onZoom: (delta: number) => void;
  onResetView: () => void;
  onSelectCountry: (country: CountryFeature) => void;
  onSelectArticle: (article: NewsArticle) => void;
}

export default function GlobeCanvas({
  countries,
  articles,
  arcs,
  selectedCountry,
  selectedArticle,
  targetViewport,
  autoRotate,
  showArcs,
  showRings,
  onToggleAutoRotate,
  onToggleArcs,
  onToggleRings,
  onZoom,
  onResetView,
  onSelectCountry,
  onSelectArticle,
}: GlobeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      setSize({
        width: el.clientWidth,
        height: el.clientHeight,
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-[radial-gradient(circle_at_50%_45%,rgba(14,35,68,0.55)_0%,rgba(5,9,20,0.98)_72%)]"
    >
      {/* Subtle starfield ambiance */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(1px 1px at 18% 24%, rgba(255,255,255,0.45), transparent), radial-gradient(1px 1px at 74% 16%, rgba(125,211,252,0.4), transparent), radial-gradient(1.5px 1.5px at 42% 78%, rgba(255,255,255,0.35), transparent), radial-gradient(1px 1px at 88% 66%, rgba(125,211,252,0.3), transparent), radial-gradient(1px 1px at 12% 72%, rgba(255,255,255,0.3), transparent)",
        }}
      />

      {size.width > 0 && size.height > 0 && (
        <GlobeInner
          width={size.width}
          height={size.height}
          countries={countries}
          articles={articles}
          arcs={arcs}
          selectedCountry={selectedCountry}
          selectedArticle={selectedArticle}
          targetViewport={targetViewport}
          autoRotate={autoRotate}
          showArcs={showArcs}
          showRings={showRings}
          onSelectCountry={onSelectCountry}
          onSelectArticle={onSelectArticle}
        />
      )}

      {/* Bottom-left Legend */}
      <div className="pointer-events-none absolute bottom-4 left-4 hidden sm:flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2 backdrop-blur-md">
        {(Object.keys(CATEGORY_META) as NewsCategory[]).map((cat) => (
          <div key={cat} className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: CATEGORY_META[cat].color }}
            />
            <span>{CATEGORY_META[cat].label}</span>
          </div>
        ))}
      </div>

      {/* Bottom-center / Bottom-right Globe Controls */}
      <div className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-950/80 p-1.5 shadow-2xl backdrop-blur-md">
        <button
          type="button"
          onClick={onToggleAutoRotate}
          title={autoRotate ? "Pause Globe Rotation" : "Resume Globe Rotation"}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
            autoRotate
              ? "bg-sky-500/20 text-sky-300 border border-sky-400/30"
              : "text-slate-300 hover:bg-white/10"
          }`}
        >
          {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span className="hidden md:inline">Orbit</span>
        </button>

        <button
          type="button"
          onClick={onToggleArcs}
          title="Toggle Global News Flow Arcs"
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
            showArcs
              ? "bg-sky-500/20 text-sky-300 border border-sky-400/30"
              : "text-slate-300 hover:bg-white/10"
          }`}
        >
          <GitBranch className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Arcs</span>
        </button>

        <button
          type="button"
          onClick={onToggleRings}
          title="Toggle Breaking Radar Pulses"
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
            showRings
              ? "bg-sky-500/20 text-sky-300 border border-sky-400/30"
              : "text-slate-300 hover:bg-white/10"
          }`}
        >
          <Radio className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Pulse</span>
        </button>

        <div className="mx-0.5 h-5 w-px bg-white/10" />

        <button
          type="button"
          onClick={() => onZoom(-0.45)}
          title="Zoom In"
          className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onZoom(0.45)}
          title="Zoom Out"
          className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onResetView}
          title="Reset Global View"
          className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Reset</span>
        </button>
      </div>

      {/* Top-center Selected Target Telemetry Pill */}
      {selectedCountry && (
        <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full border border-sky-400/35 bg-slate-950/85 px-4 py-1.5 text-xs shadow-lg backdrop-blur-md">
          <Compass className="h-3.5 w-3.5 text-sky-400" />
          <span className="font-semibold text-white">{selectedCountry.name}</span>
          <span className="font-mono text-[11px] text-sky-300">
            {selectedCountry.centroid.lat.toFixed(1)}°, {selectedCountry.centroid.lng.toFixed(1)}°
          </span>
        </div>
      )}
    </div>
  );
}
