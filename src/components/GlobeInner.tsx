"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Globe, { type GlobeMethods } from "react-globe.gl";
import * as THREE from "three";
import { CATEGORY_META } from "@/lib/categories";
import type { CountryFeature, NewsArc, NewsArticle } from "@/types/news";

export interface GlobeInnerProps {
  width: number;
  height: number;
  countries: CountryFeature[];
  articles: NewsArticle[];
  arcs: NewsArc[];
  selectedCountry: CountryFeature | null;
  selectedArticle: NewsArticle | null;
  targetViewport: { lat: number; lng: number; altitude: number; seq: number };
  autoRotate: boolean;
  showArcs: boolean;
  showRings: boolean;
  onSelectCountry: (country: CountryFeature) => void;
  onSelectArticle: (article: NewsArticle) => void;
}

interface StoryPoint {
  id: string;
  lat: number;
  lng: number;
  color: string;
  altitude: number;
  radius: number;
  article: NewsArticle;
}

interface RingDatum {
  lat: number;
  lng: number;
  maxR: number;
  propagationSpeed: number;
  repeatPeriod: number;
  color: (t: number) => string;
}

function createOceanTexture(): string {
  if (typeof document === "undefined") return "";
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "#061326");
  grad.addColorStop(0.5, "#040c1b");
  grad.addColorStop(1, "#061326");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle latitude/longitude bathymetry grid
  ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += canvas.width / 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += canvas.height / 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Equator accent
  ctx.strokeStyle = "rgba(56, 189, 248, 0.18)";
  ctx.beginPath();
  ctx.moveTo(0, canvas.height / 2);
  ctx.lineTo(canvas.width, canvas.height / 2);
  ctx.stroke();

  return canvas.toDataURL("image/png");
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function GlobeInner({
  width,
  height,
  countries,
  articles,
  arcs,
  selectedCountry,
  selectedArticle,
  targetViewport,
  autoRotate,
  showArcs,
  showRings,
  onSelectCountry,
  onSelectArticle,
}: GlobeInnerProps) {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const [hoveredCountryId, setHoveredCountryId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const oceanTextureUrl = useMemo(() => createOceanTexture(), []);

  const globeMaterial = useMemo(() => {
    return new THREE.MeshPhongMaterial({
      color: new THREE.Color("#0a1a33"),
      emissive: new THREE.Color("#030914"),
      emissiveIntensity: 0.45,
      specular: new THREE.Color("#1e40af"),
      shininess: 14,
    });
  }, []);

  // Count articles per country code & name for polygon intensity
  const countryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const art of articles) {
      const codeKey = art.countryCode.toUpperCase();
      const nameKey = art.countryName.toLowerCase();
      map.set(codeKey, (map.get(codeKey) ?? 0) + 1);
      map.set(nameKey, (map.get(nameKey) ?? 0) + 1);
    }
    return map;
  }, [articles]);

  const storyPoints: StoryPoint[] = useMemo(() => {
    const coordCounts = new Map<string, number>();
    return articles.map((art) => {
      const coordKey = `${art.lat.toFixed(1)},${art.lng.toFixed(1)}`;
      const idx = coordCounts.get(coordKey) ?? 0;
      coordCounts.set(coordKey, idx + 1);
      // Gentle spiral offset for co-located headlines
      const angle = idx * 2.39996;
      const offset = idx === 0 ? 0 : Math.min(0.85, 0.25 + idx * 0.14);
      const lat = art.lat + Math.sin(angle) * offset;
      const lng = art.lng + Math.cos(angle) * offset;
      const isSelected = selectedArticle?.id === art.id;
      return {
        id: art.id,
        lat,
        lng,
        color: isSelected ? "#ffffff" : CATEGORY_META[art.category].color,
        altitude: isSelected ? 0.12 : art.isBreaking ? 0.075 : 0.04,
        radius: isSelected ? 0.55 : art.isBreaking ? 0.42 : 0.28,
        article: art,
      };
    });
  }, [articles, selectedArticle]);

  const ringsData: RingDatum[] = useMemo(() => {
    if (!showRings) return [];
    const list: RingDatum[] = [];

    if (selectedCountry) {
      list.push({
        lat: selectedCountry.centroid.lat,
        lng: selectedCountry.centroid.lng,
        maxR: 6.5,
        propagationSpeed: 2.2,
        repeatPeriod: 1100,
        color: (t: number) => `rgba(56, 189, 248, ${Math.max(0, 1 - t)})`,
      });
    }

    const breaking = articles.filter((a) => a.isBreaking).slice(0, 10);
    for (const art of breaking) {
      const hex = CATEGORY_META[art.category].color;
      list.push({
        lat: art.lat,
        lng: art.lng,
        maxR: 4.2,
        propagationSpeed: 1.8,
        repeatPeriod: 1500,
        color: (t: number) => {
          const alpha = Math.max(0, 0.85 - t);
          if (hex === "#f59e0b") return `rgba(245, 158, 11, ${alpha})`;
          if (hex === "#a78bfa") return `rgba(167, 139, 250, ${alpha})`;
          if (hex === "#34d399") return `rgba(52, 211, 153, ${alpha})`;
          if (hex === "#fb7185") return `rgba(251, 113, 133, ${alpha})`;
          return `rgba(56, 189, 248, ${alpha})`;
        },
      });
    }
    return list;
  }, [showRings, selectedCountry, articles]);

  useEffect(() => {
    if (!ready || !globeRef.current) return;
    const controls = globeRef.current.controls();
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.45;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 130;
    controls.maxDistance = 480;
  }, [ready, autoRotate]);

  useEffect(() => {
    if (!ready || !globeRef.current) return;
    globeRef.current.pointOfView(
      {
        lat: targetViewport.lat,
        lng: targetViewport.lng,
        altitude: targetViewport.altitude,
      },
      850
    );
  }, [ready, targetViewport]);

  const getCountForCountry = (c: CountryFeature) => {
    return (
      countryCounts.get(c.iso2.toUpperCase()) ??
      countryCounts.get(c.name.toLowerCase()) ??
      0
    );
  };

  return (
    <Globe
      ref={globeRef}
      width={width}
      height={height}
      backgroundColor="rgba(0,0,0,0)"
      globeImageUrl={oceanTextureUrl || null}
      globeMaterial={globeMaterial}
      showAtmosphere={true}
      atmosphereColor="#38bdf8"
      atmosphereAltitude={0.18}
      showGraticules={true}
      onGlobeReady={() => {
        setReady(true);
        globeRef.current?.pointOfView(
          {
            lat: targetViewport.lat,
            lng: targetViewport.lng,
            altitude: targetViewport.altitude,
          },
          0
        );
      }}
      polygonsData={countries}
      polygonGeoJsonGeometry="geometry"
      polygonCapColor={(obj) => {
        const c = obj as CountryFeature;
        if (selectedCountry?.id === c.id) return "rgba(56, 189, 248, 0.58)";
        if (hoveredCountryId === c.id) return "rgba(56, 189, 248, 0.34)";
        const count = getCountForCountry(c);
        if (count >= 4) return "rgba(14, 116, 144, 0.58)";
        if (count >= 1) return "rgba(30, 58, 95, 0.72)";
        return "rgba(17, 26, 46, 0.84)";
      }}
      polygonSideColor={(obj) => {
        const c = obj as CountryFeature;
        if (selectedCountry?.id === c.id) return "rgba(56, 189, 248, 0.45)";
        return "rgba(56, 189, 248, 0.12)";
      }}
      polygonStrokeColor={(obj) => {
        const c = obj as CountryFeature;
        if (selectedCountry?.id === c.id) return "#7dd3fc";
        if (hoveredCountryId === c.id) return "#38bdf8";
        return "rgba(148, 163, 184, 0.24)";
      }}
      polygonAltitude={(obj) => {
        const c = obj as CountryFeature;
        if (selectedCountry?.id === c.id) return 0.028;
        if (hoveredCountryId === c.id) return 0.016;
        const count = getCountForCountry(c);
        return count > 0 ? 0.008 + Math.min(count * 0.0018, 0.01) : 0.005;
      }}
      polygonsTransitionDuration={260}
      polygonLabel={(obj) => {
        const c = obj as CountryFeature;
        const count = getCountForCountry(c);
        return `
          <div style="background: rgba(7, 13, 26, 0.92); border: 1px solid rgba(56, 189, 248, 0.35); border-radius: 10px; padding: 8px 12px; color: #f8fafc; font-family: system-ui, sans-serif; box-shadow: 0 12px 28px rgba(0,0,0,0.45); backdrop-filter: blur(8px);">
            <div style="font-weight: 600; font-size: 13px; display: flex; align-items: center; gap: 6px;">
              <span>${escapeHtml(c.name)}</span>
              <span style="font-size: 10px; color: #38bdf8; font-family: monospace;">${escapeHtml(c.iso2)}</span>
            </div>
            <div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">
              ${escapeHtml(c.region)} · <span style="color: ${count > 0 ? "#34d399" : "#94a3b8"}; font-weight: 600;">${count} ${count === 1 ? "dispatch" : "dispatches"}</span>
            </div>
            <div style="font-size: 10px; color: #64748b; margin-top: 3px;">Click to open country briefing</div>
          </div>
        `;
      }}
      onPolygonHover={(poly) => {
        setHoveredCountryId(poly ? (poly as CountryFeature).id : null);
      }}
      onPolygonClick={(poly) => {
        if (poly) {
          onSelectCountry(poly as CountryFeature);
        }
      }}
      pointsData={storyPoints}
      pointLat="lat"
      pointLng="lng"
      pointColor="color"
      pointAltitude="altitude"
      pointRadius="radius"
      pointResolution={12}
      pointsMerge={false}
      pointsTransitionDuration={300}
      pointLabel={(obj) => {
        const pt = obj as StoryPoint;
        const art = pt.article;
        const meta = CATEGORY_META[art.category];
        return `
          <div style="max-width: 260px; background: rgba(7, 13, 26, 0.94); border: 1px solid rgba(255,255,255,0.16); border-radius: 10px; padding: 10px 12px; color: #f8fafc; font-family: system-ui, sans-serif; box-shadow: 0 12px 28px rgba(0,0,0,0.5);">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px;">
              <span style="font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: ${meta.color};">${escapeHtml(meta.label)}</span>
              <span style="font-size: 10px; color: #94a3b8;">${escapeHtml(art.source)}</span>
            </div>
            <div style="font-size: 12px; font-weight: 600; line-height: 1.35;">${escapeHtml(art.title)}</div>
            <div style="font-size: 10px; color: #38bdf8; margin-top: 5px;">${escapeHtml(art.countryName)} · Click pin to read</div>
          </div>
        `;
      }}
      onPointClick={(obj) => {
        const pt = obj as StoryPoint;
        onSelectArticle(pt.article);
      }}
      ringsData={ringsData}
      ringLat="lat"
      ringLng="lng"
      ringColor="color"
      ringMaxRadius="maxR"
      ringPropagationSpeed="propagationSpeed"
      ringRepeatPeriod="repeatPeriod"
      arcsData={showArcs ? arcs : []}
      arcStartLat="startLat"
      arcStartLng="startLng"
      arcEndLat="endLat"
      arcEndLng="endLng"
      arcColor="color"
      arcAltitudeAutoScale={0.35}
      arcStroke={0.45}
      arcDashLength={0.4}
      arcDashGap={0.22}
      arcDashAnimateTime={2400}
      arcLabel={(obj) => {
        const arc = obj as NewsArc;
        return `
          <div style="background: rgba(7, 13, 26, 0.92); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 8px; padding: 6px 10px; color: #e2e8f0; font-size: 11px; font-family: system-ui, sans-serif;">
            <div style="font-weight: 600; color: #7dd3fc;">${escapeHtml(arc.sourceCountry)} ↔ ${escapeHtml(arc.targetCountry)}</div>
            <div style="color: #94a3b8; margin-top: 2px;">${escapeHtml(arc.label)}</div>
          </div>
        `;
      }}
      showPointerCursor={(objType) => objType === "polygon" || objType === "point"}
    />
  );
}
