"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { geoGraticule10, geoNaturalEarth1, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { Feature, FeatureCollection, Geometry, LineString } from "geojson";
import worldAtlas from "world-atlas/countries-110m.json";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Crown,
  Globe2,
  LocateFixed,
  Minus,
  MousePointerClick,
  Plus,
  Sparkles,
} from "lucide-react";
import type { WorldMedalTier } from "@/lib/world-map/types";

export interface WorldMapCountryNode {
  code: string;
  countryNameEn: string;
  countryNameTh: string;
  cityHub: string;
  flag: string;
  cefrRange: string;
  taglineTh?: string;
  avgAccuracy?: number;
  totalXpPossible?: number;
  themeColor: "blue" | "violet" | "mint" | "amber" | "pink";
  mapCoords: { x: number; y: number };
  regionLabel: string;
  totalModules: number;
  completedCount: number;
  progressPct: number;
  medals: WorldMedalTier[];
  recommendedDifficulty: string;
}

const MAP_WIDTH = 1040;
const MAP_HEIGHT = 500;

/**
 * Primary highlighted country polygon IDs spread across distinct continents
 * so markers never clump together on the world map view.
 * (All 8 language tracks, routes, XP, and lessons remain completely unchanged.)
 */
const HUB_ISO_ID: Record<string, string> = {
  en: "840", // North America (United States — English speaking hub)
  es: "032", // South America (Argentina — Spanish speaking hub)
  de: "276", // Europe (Germany)
  fr: "180", // Africa (DR Congo — largest Francophone nation in the world)
  zh: "156", // East/Central Asia (China)
  th: "764", // Southeast Asia (Thailand)
  ko: "410", // Northeast Asia (South Korea)
  ja: "392", // Pacific / East Asia (Japan)
};

/** Optional secondary heritage country polygons softly tinted when their hub is active */
const HUB_SECONDARY_ISO_IDS: Record<string, string[]> = {
  en: ["826", "036", "124"], // UK, Australia, Canada
  es: ["724", "484", "170"], // Spain, Mexico, Colombia
  fr: ["250", "012", "504"], // France, Algeria, Morocco
};

/** Spread-out geographic [lon, lat] anchors + optional visual leader offsets so zero pins ever collide */
const HUB_PIN_CONFIG: Record<string, { lonLat: [number, number]; dx: number; dy: number; continentTh: string }> = {
  en: { lonLat: [-98.5, 39.8], dx: 0, dy: 0, continentTh: "อเมริกาเหนือ" },
  es: { lonLat: [-64.0, -34.0], dx: 0, dy: 0, continentTh: "อเมริกาใต้" },
  de: { lonLat: [10.4, 51.2], dx: 0, dy: 0, continentTh: "ยุโรป" },
  fr: { lonLat: [22.0, -2.0], dx: 0, dy: 0, continentTh: "แอฟริกา" },
  zh: { lonLat: [100.0, 38.0], dx: -26, dy: -16, continentTh: "เอเชียกลาง/ตะวันออก" },
  th: { lonLat: [101.0, 14.0], dx: -16, dy: 28, continentTh: "เอเชียตะวันออกเฉียงใต้" },
  ko: { lonLat: [127.8, 36.5], dx: 22, dy: -36, continentTh: "เอเชียตะวันออก" },
  ja: { lonLat: [139.7, 36.2], dx: 48, dy: 14, continentTh: "แปซิฟิก/เอเชีย" },
};

const FLIGHT_ROUTES: Array<[string, string]> = [
  ["en", "es"],
  ["en", "de"],
  ["de", "fr"],
  ["fr", "th"],
  ["de", "zh"],
  ["zh", "th"],
  ["zh", "ko"],
  ["ko", "ja"],
];

/** Crisp inline SVG circular flags (renders vibrantly on Windows, macOS, Linux, iOS, and Android) */
function renderSvgFlag(code: string) {
  switch (code) {
    case "en": // United Kingdom Union Jack (vivid & crisp)
      return (
        <>
          <rect x="-13" y="-13" width="26" height="26" fill="#012169" />
          <path d="M-13,-13 L13,13 M13,-13 L-13,13" stroke="#FFFFFF" strokeWidth="4.6" />
          <path d="M-13,-13 L13,13 M13,-13 L-13,13" stroke="#C8102E" strokeWidth="2.2" />
          <path d="M0,-13 V13 M-13,0 H13" stroke="#FFFFFF" strokeWidth="6" />
          <path d="M0,-13 V13 M-13,0 H13" stroke="#C8102E" strokeWidth="3.4" />
        </>
      );
    case "fr": // France tricolor
      return (
        <>
          <rect x="-13" y="-13" width="9" height="26" fill="#002395" />
          <rect x="-4" y="-13" width="8" height="26" fill="#FFFFFF" />
          <rect x="4" y="-13" width="9" height="26" fill="#ED2939" />
        </>
      );
    case "es": // Spain
      return (
        <>
          <rect x="-13" y="-13" width="26" height="26" fill="#AA151B" />
          <rect x="-13" y="-6.5" width="26" height="13" fill="#F1BF00" />
        </>
      );
    case "de": // Germany
      return (
        <>
          <rect x="-13" y="-13" width="26" height="8.7" fill="#111827" />
          <rect x="-13" y="-4.3" width="26" height="8.6" fill="#DD0000" />
          <rect x="-13" y="4.3" width="26" height="8.7" fill="#FFCE00" />
        </>
      );
    case "zh": // China
      return (
        <>
          <rect x="-13" y="-13" width="26" height="26" fill="#DE2910" />
          <polygon points="-5,-6 -3.8,-2.5 -0.2,-2.5 -3.1,-0.4 -2,3.1 -5,1 -8,3.1 -6.9,-0.4 -9.8,-2.5 -6.2,-2.5" fill="#FFDE00" />
          <circle cx="2" cy="-6" r="1.1" fill="#FFDE00" />
          <circle cx="4.5" cy="-3.5" r="1.1" fill="#FFDE00" />
          <circle cx="4.5" cy="0" r="1.1" fill="#FFDE00" />
          <circle cx="2" cy="2.5" r="1.1" fill="#FFDE00" />
        </>
      );
    case "ja": // Japan
      return (
        <>
          <rect x="-13" y="-13" width="26" height="26" fill="#FFFFFF" />
          <circle cx="0" cy="0" r="6.3" fill="#BC002D" />
        </>
      );
    case "ko": // South Korea
      return (
        <>
          <rect x="-13" y="-13" width="26" height="26" fill="#FFFFFF" />
          <path d="M-5.5,0 A5.5,5.5 0 0,1 5.5,0 Z" fill="#CD2E3A" />
          <path d="M-5.5,0 A5.5,5.5 0 0,0 5.5,0 Z" fill="#0047A0" />
          <circle cx="-2.75" cy="0" r="2.75" fill="#CD2E3A" />
          <circle cx="2.75" cy="0" r="2.75" fill="#0047A0" />
          <path d="M-9,-7 L-6,-4 M9,-7 L6,-4 M-9,7 L-6,4 M9,7 L6,4" stroke="#111827" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case "th": // Thailand
      return (
        <>
          <rect x="-13" y="-13" width="26" height="26" fill="#A51931" />
          <rect x="-13" y="-8.5" width="26" height="17" fill="#F4F5F8" />
          <rect x="-13" y="-4.5" width="26" height="9" fill="#2D2A4A" />
        </>
      );
    default:
      return <rect x="-13" y="-13" width="26" height="26" fill="#3B82F6" />;
  }
}

const THEME_PALETTE: Record<
  WorldMapCountryNode["themeColor"],
  {
    fill: string;
    fillSoft: string;
    stroke: string;
    glow: string;
    gradient: string;
    pillText: string;
  }
> = {
  blue: {
    fill: "#3B82F6",
    fillSoft: "#60A5FA",
    stroke: "#BFDBFE",
    glow: "rgba(59,130,246,0.55)",
    gradient: "from-blue-500 to-indigo-600",
    pillText: "text-blue-700 bg-blue-50 border-blue-200",
  },
  violet: {
    fill: "#8B5CF6",
    fillSoft: "#A78BFA",
    stroke: "#DDD6FE",
    glow: "rgba(139,92,246,0.55)",
    gradient: "from-violet-500 to-purple-600",
    pillText: "text-violet-700 bg-violet-50 border-violet-200",
  },
  mint: {
    fill: "#10B981",
    fillSoft: "#34D399",
    stroke: "#A7F3D0",
    glow: "rgba(16,185,129,0.55)",
    gradient: "from-emerald-500 to-teal-600",
    pillText: "text-emerald-700 bg-emerald-50 border-emerald-200",
  },
  amber: {
    fill: "#F59E0B",
    fillSoft: "#FBBF24",
    stroke: "#FDE68A",
    glow: "rgba(245,158,11,0.55)",
    gradient: "from-amber-400 to-orange-500",
    pillText: "text-amber-800 bg-amber-50 border-amber-200",
  },
  pink: {
    fill: "#EC4899",
    fillSoft: "#F472B6",
    stroke: "#FBCFE8",
    glow: "rgba(236,72,153,0.55)",
    gradient: "from-pink-500 to-rose-600",
    pillText: "text-pink-700 bg-pink-50 border-pink-200",
  },
};

type CameraPreset = "world" | "americas" | "emea" | "asia";

interface CameraState {
  scale: number;
  tx: number;
  ty: number;
}

const CAMERA_PRESETS: Record<CameraPreset, CameraState> = {
  world: { scale: 1, tx: 0, ty: 0 },
  americas: { scale: 1.9, tx: -100, ty: -180 },
  emea: { scale: 2.1, tx: -620, ty: -115 },
  asia: { scale: 2.15, tx: -1080, ty: -145 },
};

function clampCamera(scale: number, tx: number, ty: number): CameraState {
  const s = Math.max(1, Math.min(4.8, scale));
  if (s <= 1.001) return { scale: 1, tx: 0, ty: 0 };
  const minTx = MAP_WIDTH * (1 - s);
  const minTy = MAP_HEIGHT * (1 - s);
  return {
    scale: s,
    tx: Math.max(minTx, Math.min(0, tx)),
    ty: Math.max(minTy, Math.min(0, ty)),
  };
}

export function WorldMapSvg({
  countries,
  selectedCode,
  onSelectCountry,
  onOpenCountry,
}: {
  countries: WorldMapCountryNode[];
  selectedCode?: string | null;
  onSelectCountry: (code: string) => void;
  onOpenCountry?: (code: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    active: boolean;
    captured: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    originTx: number;
    originTy: number;
    moved: boolean;
  }>({
    active: false,
    captured: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    originTx: 0,
    originTy: 0,
    moved: false,
  });
  const suppressClickUntilRef = useRef<number>(0);

  const [hoveredCode, setHoveredCode] = useState<string | null>(null);
  const [camera, setCamera] = useState<CameraState>(CAMERA_PRESETS.world);
  const [isDragging, setIsDragging] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPreset>("world");

  // Compute Natural Earth projection & real country geometries once
  const geo = useMemo(() => {
    const topo = worldAtlas as unknown as Topology<{
      countries: GeometryCollection<{ name?: string }>;
      land: GeometryCollection;
    }>;

    const countryCollection = feature(
      topo,
      topo.objects.countries
    ) as unknown as FeatureCollection<Geometry, { name?: string }>;

    const landFeature = feature(topo, topo.objects.land);
    const bordersMesh = mesh(topo, topo.objects.countries, (a, b) => a !== b);

    const projection = geoNaturalEarth1().fitExtent(
      [
        [18, 16],
        [MAP_WIDTH - 18, MAP_HEIGHT - 16],
      ],
      { type: "Sphere" }
    );

    const pathGen = geoPath(projection);
    const spherePath = pathGen({ type: "Sphere" }) || "";
    const graticulePath = pathGen(geoGraticule10()) || "";
    const landPath = pathGen(landFeature) || "";
    const bordersPath = pathGen(bordersMesh) || "";

    const isoToHubCode = new Map<string, string>();
    const isoToSecondaryHub = new Map<string, string>();
    for (const [hubCode, isoId] of Object.entries(HUB_ISO_ID)) {
      isoToHubCode.set(isoId, hubCode);
    }
    for (const [hubCode, secIds] of Object.entries(HUB_SECONDARY_ISO_IDS)) {
      for (const sid of secIds) isoToSecondaryHub.set(sid, hubCode);
    }

    const countryPaths = countryCollection.features.map((f: Feature<Geometry, { name?: string }>) => {
      const idStr = String(f.id ?? "");
      return {
        id: idStr,
        name: f.properties?.name || "",
        hubCode: isoToHubCode.get(idStr) || null,
        secondaryHubCode: isoToSecondaryHub.get(idStr) || null,
        d: pathGen(f) || "",
      };
    });

    const projectedHubs: Record<string, { anchor: [number, number]; pin: [number, number]; hasLeader: boolean; continentTh: string }> = {};
    for (const [code, cfg] of Object.entries(HUB_PIN_CONFIG)) {
      const pt = projection(cfg.lonLat);
      if (pt) {
        projectedHubs[code] = {
          anchor: [pt[0], pt[1]],
          pin: [pt[0] + cfg.dx, pt[1] + cfg.dy],
          hasLeader: cfg.dx !== 0 || cfg.dy !== 0,
          continentTh: cfg.continentTh,
        };
      }
    }

    const routePaths = FLIGHT_ROUTES.map(([from, to]) => {
      const a = HUB_PIN_CONFIG[from]?.lonLat;
      const b = HUB_PIN_CONFIG[to]?.lonLat;
      if (!a || !b) return null;
      const line: LineString = { type: "LineString", coordinates: [a, b] };
      return {
        key: `${from}-${to}`,
        from,
        to,
        d: pathGen(line) || "",
      };
    }).filter((r): r is { key: string; from: string; to: string; d: string } => Boolean(r && r.d));

    return {
      spherePath,
      graticulePath,
      landPath,
      bordersPath,
      countryPaths,
      projectedHubs,
      routePaths,
    };
  }, []);

  const byCode = useMemo(() => new Map(countries.map((c) => [c.code, c])), [countries]);
  // Never silently fall back to countries[0] ("en" / North America) when nothing is selected
  const activeNode =
    (hoveredCode ? byCode.get(hoveredCode) : undefined) ||
    (selectedCode ? byCode.get(selectedCode) : undefined) ||
    null;

  function shouldIgnoreClickAfterDrag() {
    return Date.now() < suppressClickUntilRef.current;
  }

  function openHub(code: string) {
    if (onOpenCountry) {
      onOpenCountry(code);
    } else {
      onSelectCountry(code);
    }
  }

  function applyZoomAt(factor: number, focusSvgX = MAP_WIDTH / 2, focusSvgY = MAP_HEIGHT / 2) {
    setActivePreset("world");
    setCamera((prev) => {
      const nextScale = Math.max(1, Math.min(4.8, prev.scale * factor));
      const worldX = (focusSvgX - prev.tx) / prev.scale;
      const worldY = (focusSvgY - prev.ty) / prev.scale;
      const nextTx = focusSvgX - worldX * nextScale;
      const nextTy = focusSvgY - worldY * nextScale;
      return clampCamera(nextScale, nextTx, nextTy);
    });
  }

  function jumpToPreset(preset: CameraPreset) {
    setActivePreset(preset);
    if (preset === "world") {
      setCamera(CAMERA_PRESETS.world);
      return;
    }
    const targetCoords =
      preset === "americas"
        ? [330, 240]
        : preset === "emea"
        ? [555, 180]
        : [805, 160];
    const scale = preset === "americas" ? 1.85 : preset === "emea" ? 2.15 : 2.15;
    const tx = MAP_WIDTH / 2 - targetCoords[0] * scale;
    const ty = MAP_HEIGHT / 2 - targetCoords[1] * scale;
    setCamera(clampCamera(scale, tx, ty));
  }

  function focusOnCountryPin(code: string) {
    const entry = geo.projectedHubs[code];
    if (!entry) return;
    const scale = 2.4;
    const tx = MAP_WIDTH / 2 - entry.pin[0] * scale;
    const ty = MAP_HEIGHT / 2 - entry.pin[1] * scale;
    setCamera(clampCamera(scale, tx, ty));
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (!containerRef.current) return;
    e.preventDefault();
    const rect = containerRef.current.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * MAP_WIDTH;
    const sy = ((e.clientY - rect.top) / rect.height) * MAP_HEIGHT;
    const factor = e.deltaY < 0 ? 1.24 : 1 / 1.24;
    applyZoomAt(factor, sx, sy);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    // Only primary mouse button / touch starts a potential pan gesture
    if (e.pointerType === "mouse" && e.button !== 0) return;
    // Never hijack pointerdown on HTML controls or SVG hub pins (Element works for both HTML & SVG)
    const target = e.target as Element | null;
    if (target?.closest?.("button, a, [data-hub-pin='true']")) return;
    dragRef.current = {
      active: true,
      captured: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originTx: camera.tx,
      originTy: camera.ty,
      moved: false,
    };
    // IMPORTANT: Do NOT call setPointerCapture() here!
    // Eagerly capturing on the container retargets pointerup/click away from SVG country polygons & pins.
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const dx = ((e.clientX - dragRef.current.startX) / rect.width) * MAP_WIDTH;
    const dy = ((e.clientY - dragRef.current.startY) / rect.height) * MAP_HEIGHT;
    if (!dragRef.current.moved) {
      if (Math.hypot(dx, dy) <= 6) return;
      dragRef.current.moved = true;
      setIsDragging(true);
      if (dragRef.current.pointerId !== null && !dragRef.current.captured) {
        try {
          e.currentTarget.setPointerCapture(dragRef.current.pointerId);
          dragRef.current.captured = true;
        } catch {
          // Ignore if pointer capture isn't supported
        }
      }
    }
    setCamera((prev) => clampCamera(prev.scale, dragRef.current.originTx + dx, dragRef.current.originTy + dy));
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const wasMoved = dragRef.current.moved;
    const wasCaptured = dragRef.current.captured;
    const pid = dragRef.current.pointerId;
    dragRef.current.active = false;
    dragRef.current.captured = false;
    dragRef.current.pointerId = null;
    dragRef.current.moved = false;
    setIsDragging(false);
    if (wasMoved) {
      suppressClickUntilRef.current = Date.now() + 180;
    }
    if (wasCaptured && pid !== null) {
      try {
        e.currentTarget.releasePointerCapture(pid);
      } catch {
        // Ignore if pointer capture wasn't held
      }
    }
  }

  const markerScale = 1 / Math.pow(camera.scale, 0.52);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-[#0A1931] shadow-[0_24px_60px_-20px_rgba(15,23,42,0.45)]">
      {/* Subtle Top Specular Accent */}
      <div className="grid grid-cols-5 h-1">
        <div className="bg-blue-500" />
        <div className="bg-violet-500" />
        <div className="bg-emerald-400" />
        <div className="bg-amber-400" />
        <div className="bg-pink-500" />
      </div>

      {/* Floating Glassmorphic Top HUD */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 py-3.5 bg-gradient-to-b from-[#0C1F3D]/95 via-[#0C1F3D]/80 to-transparent">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
            <Compass className="h-3.5 w-3.5 text-sky-300" />
            <span>Realistic Interactive Atlas</span>
            <span className="hidden sm:inline text-white/50">·</span>
            <span className="hidden sm:inline text-sky-200 font-mono text-[11px]">
              Natural Earth · 8 Hubs
            </span>
          </div>

          <div className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-900/40 px-3 py-1 text-[11px] text-slate-300 backdrop-blur-md">
            <MousePointerClick className="h-3 w-3 text-amber-300" />
            <span>ลากเพื่อเลื่อน · Scroll เพื่อซูม · คลิกประเทศเพื่อดูรายละเอียด</span>
          </div>
        </div>

        {/* Region Camera Focus Presets */}
        <div className="flex flex-wrap items-center gap-1 rounded-full border border-white/15 bg-slate-900/55 p-1 backdrop-blur-md">
          {(
            [
              { id: "world", label: "🌍 ทั้งโลก" },
              { id: "americas", label: "🌎 อเมริกา" },
              { id: "emea", label: "🌍 ยุโรป–แอฟริกา" },
              { id: "asia", label: "🌏 เอเชีย" },
            ] as const
          ).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => jumpToPreset(preset.id)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition-all ${
                activePreset === preset.id && (preset.id === "world" ? camera.scale <= 1.05 : camera.scale > 1.5)
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-200 hover:bg-white/15"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Realistic Ocean + Continent Interactive Viewport */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative w-full overflow-hidden touch-none ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        style={{ aspectRatio: "1040 / 500", minHeight: 280, maxHeight: 540 }}
      >
        {/* Atmospheric Radial Ocean Backlight */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 70% at 50% 45%, #1A4B84 0%, #0E2952 52%, #07142A 100%)",
          }}
        />

        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          className="relative z-10 h-full w-full select-none"
          role="img"
          aria-label="Interactive Realistic World Map for Advanced Language Learning"
        >
          <defs>
            {/* 3D Globe Ocean Shading */}
            <radialGradient id="oceanSphereGrad" cx="46%" cy="38%" r="65%">
              <stop offset="0%" stopColor="#2667A8" />
              <stop offset="48%" stopColor="#164277" />
              <stop offset="85%" stopColor="#0C2447" />
              <stop offset="100%" stopColor="#07152C" />
            </radialGradient>

            {/* Subtle Ocean Specular Sheen */}
            <radialGradient id="oceanSheen" cx="35%" cy="22%" r="48%">
              <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0" />
            </radialGradient>

            {/* Natural Topographic Landmass Fill */}
            <linearGradient id="terrainBaseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E6EDF5" />
              <stop offset="50%" stopColor="#D6E0EB" />
              <stop offset="100%" stopColor="#C4D3E3" />
            </linearGradient>

            {/* Terrain Micro-Relief Pattern */}
            <pattern id="topoNoise" width="12" height="12" patternUnits="userSpaceOnUse">
              <path
                d="M 0 6 Q 3 4 6 6 T 12 6"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="0.35"
                strokeOpacity="0.18"
              />
            </pattern>

            {/* Route Glow Gradient */}
            <linearGradient id="flightRouteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="50%" stopColor="#C084FC" />
              <stop offset="100%" stopColor="#F472B6" />
            </linearGradient>

            {/* Coastal Shelf & 3D Elevation Drop Shadow */}
            <filter id="continentDepth" x="-6%" y="-6%" width="112%" height="114%">
              <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#020617" floodOpacity="0.55" />
            </filter>

            <filter id="hubCountryGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#FFFFFF" floodOpacity="0.45" />
            </filter>

            <filter id="pinElevation" x="-50%" y="-50%" width="200%" height="200%">
              <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#020617" floodOpacity="0.5" />
            </filter>

            <clipPath id="sphereClip">
              <path d={geo.spherePath} />
            </clipPath>
          </defs>

          {/* Transformed Map Camera Group */}
          <g
            style={{
              transform: `translate(${camera.tx}px, ${camera.ty}px) scale(${camera.scale})`,
              transformOrigin: "0 0",
              transition: isDragging ? "none" : "transform 480ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {/* Ocean Sphere Surface */}
            <path d={geo.spherePath} fill="url(#oceanSphereGrad)" stroke="#38BDF8" strokeOpacity="0.3" strokeWidth="1" />
            <path d={geo.spherePath} fill="url(#oceanSheen)" clipPath="url(#sphereClip)" />

            {/* Latitude / Longitude Graticule */}
            <path
              d={geo.graticulePath}
              fill="none"
              stroke="#7DD3FC"
              strokeOpacity="0.14"
              strokeWidth={0.55 / Math.sqrt(camera.scale)}
              clipPath="url(#sphereClip)"
            />

            {/* Shallow Coastal Shelf Glow Around Continents */}
            <path
              d={geo.landPath}
              fill="none"
              stroke="#38BDF8"
              strokeOpacity="0.28"
              strokeWidth={4.5 / Math.sqrt(camera.scale)}
              strokeLinejoin="round"
            />

            {/* Base Continent Terrain & Elevation */}
            <path
              d={geo.landPath}
              fill="url(#terrainBaseGrad)"
              filter="url(#continentDepth)"
            />
            <path d={geo.landPath} fill="url(#topoNoise)" opacity="0.7" />

            {/* Individual Countries with True Natural Earth Borders */}
            <g>
              {geo.countryPaths.map((cp) => {
                const hub = cp.hubCode ? byCode.get(cp.hubCode) : null;
                const secondaryHub = cp.secondaryHubCode ? byCode.get(cp.secondaryHubCode) : null;
                if (!hub && !secondaryHub) {
                  return (
                    <path
                      key={cp.id + cp.name}
                      d={cp.d}
                      fill="transparent"
                      className="transition-colors duration-200 hover:fill-[#93C5FD]/25"
                    />
                  );
                }

                if (!hub && secondaryHub) {
                  const sPalette = THEME_PALETTE[secondaryHub.themeColor] || THEME_PALETTE.blue;
                  const sActive = selectedCode === secondaryHub.code || hoveredCode === secondaryHub.code;
                  return (
                    <path
                      key={cp.id + cp.name}
                      d={cp.d}
                      fill={sPalette.fillSoft}
                      fillOpacity={sActive ? 0.55 : 0.22}
                      stroke={sPalette.stroke}
                      strokeWidth={0.5 / Math.sqrt(camera.scale)}
                      className="cursor-pointer transition-all duration-200"
                      onMouseEnter={() => setHoveredCode(secondaryHub.code)}
                      onMouseLeave={() => setHoveredCode(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (shouldIgnoreClickAfterDrag()) return;
                        onSelectCountry(secondaryHub.code);
                      }}
                    />
                  );
                }

                if (!hub) return null;
                const palette = THEME_PALETTE[hub.themeColor] || THEME_PALETTE.blue;
                const isActive = selectedCode === hub.code || hoveredCode === hub.code;
                const hasGold = hub.medals.includes("gold");

                return (
                  <path
                    key={cp.id + cp.name}
                    d={cp.d}
                    fill={hasGold ? "#F59E0B" : isActive ? palette.fill : palette.fillSoft}
                    fillOpacity={isActive ? 0.94 : 0.72}
                    stroke={isActive ? "#FFFFFF" : palette.stroke}
                    strokeWidth={isActive ? 1.4 / Math.sqrt(camera.scale) : 0.75 / Math.sqrt(camera.scale)}
                    filter={isActive ? "url(#hubCountryGlow)" : undefined}
                    className="cursor-pointer transition-all duration-200"
                    onMouseEnter={() => setHoveredCode(hub.code)}
                    onMouseLeave={() => setHoveredCode(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (shouldIgnoreClickAfterDrag()) return;
                      onSelectCountry(hub.code);
                    }}
                  />
                );
              })}
            </g>

            {/* Crisp Real National Border Lines */}
            <path
              d={geo.bordersPath}
              fill="none"
              stroke="#64748B"
              strokeOpacity="0.45"
              strokeWidth={0.55 / Math.sqrt(camera.scale)}
              pointerEvents="none"
            />

            {/* Animated Great-Circle Flight Arcs Connecting the 8 Hubs */}
            <g fill="none" pointerEvents="none">
              {geo.routePaths.map((route) => {
                const isHighlighted =
                  hoveredCode === route.from ||
                  hoveredCode === route.to ||
                  selectedCode === route.from ||
                  selectedCode === route.to;
                return (
                  <g key={route.key}>
                    <path
                      d={route.d}
                      stroke={isHighlighted ? "#FDE68A" : "url(#flightRouteGrad)"}
                      strokeOpacity={isHighlighted ? 0.95 : 0.48}
                      strokeWidth={(isHighlighted ? 2.2 : 1.25) / Math.sqrt(camera.scale)}
                      strokeDasharray={`${5 / Math.sqrt(camera.scale)} ${4 / Math.sqrt(camera.scale)}`}
                      strokeLinecap="round"
                    >
                      <animate
                        attributeName="stroke-dashoffset"
                        from="18"
                        to="0"
                        dur={isHighlighted ? "1.2s" : "3.2s"}
                        repeatCount="indefinite"
                      />
                    </path>
                  </g>
                );
              })}
            </g>

            {/* Leader Lines connecting offset pins cleanly to exact geographic cities */}
            <g pointerEvents="none">
              {countries.map((node) => {
                const entry = geo.projectedHubs[node.code];
                if (!entry || !entry.hasLeader) return null;
                const palette = THEME_PALETTE[node.themeColor] || THEME_PALETTE.blue;
                const isActive = selectedCode === node.code || hoveredCode === node.code;
                return (
                  <g key={`leader-${node.code}`}>
                    <line
                      x1={entry.anchor[0]}
                      y1={entry.anchor[1]}
                      x2={entry.pin[0]}
                      y2={entry.pin[1]}
                      stroke={isActive ? "#FFFFFF" : palette.fillSoft}
                      strokeWidth={(isActive ? 1.6 : 1.1) / Math.sqrt(camera.scale)}
                      strokeOpacity="0.85"
                    />
                    <circle
                      cx={entry.anchor[0]}
                      cy={entry.anchor[1]}
                      r={3.2 / Math.sqrt(camera.scale)}
                      fill={palette.fill}
                      stroke="#FFFFFF"
                      strokeWidth={1 / Math.sqrt(camera.scale)}
                    />
                  </g>
                );
              })}
            </g>

            {/* 3D-Inspired Interactive Country Markers (Zero Overlap Across Continents + Real SVG Flags) */}
            {countries.map((node) => {
              const entry = geo.projectedHubs[node.code];
              if (!entry) return null;
              const palette = THEME_PALETTE[node.themeColor] || THEME_PALETTE.blue;
              const isSelected = selectedCode === node.code;
              const isHovered = hoveredCode === node.code;
              const isActive = isSelected || isHovered;
              const hasGold = node.medals.includes("gold");
              const isComplete = node.progressPct === 100;
              const ringR = 16;
              const circ = 2 * Math.PI * ringR;
              const dashOffset = circ * (1 - node.progressPct / 100);
              const flagClipId = `hub-flag-clip-${node.code}`;

              return (
                <g
                  key={node.code}
                  data-hub-pin="true"
                  data-country-code={node.code}
                  transform={`translate(${entry.pin[0]}, ${entry.pin[1]}) scale(${markerScale})`}
                  className="cursor-pointer focus:outline-none"
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.countryNameEn} (${node.cityHub}) — ${node.completedCount}/${node.totalModules}`}
                  onMouseEnter={() => setHoveredCode(node.code)}
                  onMouseLeave={() => setHoveredCode(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (shouldIgnoreClickAfterDrag()) return;
                    if (isSelected) {
                      openHub(node.code);
                    } else {
                      onSelectCountry(node.code);
                    }
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    openHub(node.code);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openHub(node.code);
                    }
                  }}
                >
                  <defs>
                    <clipPath id={flagClipId}>
                      <circle r="12.4" />
                    </clipPath>
                  </defs>

                  {/* Dedicated clean hit area so clicks on the pin are always accurate */}
                  <circle r="20" fill="transparent" />

                  {/* Animated Radar Pulse Ring (non-interactive so it never steals neighbor clicks) */}
                  <circle
                    r={isActive ? 22 : 17}
                    fill={hasGold ? "#F59E0B" : palette.fill}
                    opacity="0.28"
                    pointerEvents="none"
                  >
                    <animate
                      attributeName="r"
                      values="15;27;15"
                      dur={isActive ? "1.6s" : "3s"}
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0.4;0;0.4"
                      dur={isActive ? "1.6s" : "3s"}
                      repeatCount="indefinite"
                    />
                  </circle>

                  {/* Ground Elevation Shadow */}
                  <ellipse cx="0" cy="20" rx="7" ry="2.4" fill="#020617" opacity="0.35" pointerEvents="none" />

                  {/* Beveled Outer Progress Ring */}
                  <circle
                    r={ringR}
                    fill="#0F172A"
                    fillOpacity="0.92"
                    stroke="#FFFFFF"
                    strokeWidth={isActive ? "2.6" : "1.8"}
                    filter="url(#pinElevation)"
                  />
                  <circle
                    r={ringR}
                    fill="none"
                    stroke={hasGold ? "#FBBF24" : isComplete ? "#34D399" : palette.fillSoft}
                    strokeWidth="2.8"
                    strokeDasharray={circ}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                    transform="rotate(-90)"
                  />

                  {/* Crisp Cross-Platform SVG Flag Core */}
                  <g clipPath={`url(#${flagClipId})`}>
                    {renderSvgFlag(node.code)}
                  </g>
                  <circle
                    r="12.4"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeOpacity="0.65"
                    strokeWidth="0.9"
                  />

                  {/* Completion / Gold Crown Mini-Badge */}
                  {(hasGold || isComplete) && (
                    <g transform="translate(11, -11)">
                      <circle
                        r="6.2"
                        fill={hasGold ? "#F59E0B" : "#10B981"}
                        stroke="#FFFFFF"
                        strokeWidth="1.4"
                      />
                      <text textAnchor="middle" dominantBaseline="central" fontSize="7" fill="#FFFFFF" fontWeight="bold">
                        {hasGold ? "★" : "✓"}
                      </text>
                    </g>
                  )}

                  {/* Clean Country Code Label Tag */}
                  <g transform={`translate(0, ${isActive ? 25 : 23})`}>
                    <rect
                      x="-22"
                      y="-7.5"
                      width="44"
                      height="15"
                      rx="7.5"
                      fill={isActive ? palette.fill : "#0F172A"}
                      fillOpacity={isActive ? "0.98" : "0.88"}
                      stroke="#FFFFFF"
                      strokeOpacity={isActive ? "0.9" : "0.32"}
                      strokeWidth="0.9"
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#FFFFFF"
                      fontSize="7.6"
                      fontWeight="700"
                      fontFamily="ui-monospace, SFMono-Regular, monospace"
                    >
                      {node.code.toUpperCase()} {node.completedCount}/{node.totalModules}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Bottom-Right Floating Zoom Controls */}
        <div className="absolute right-3.5 bottom-3.5 z-20 flex flex-col gap-1.5 rounded-2xl border border-white/15 bg-slate-900/75 p-1.5 shadow-lg backdrop-blur-md">
          <button
            type="button"
            onClick={() => applyZoomAt(1.38)}
            aria-label="Zoom in"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-white hover:bg-white/15 transition-colors"
          >
            <Plus className="h-4 w-4" />
          </button>
          <div className="text-center font-mono text-[10px] font-bold text-sky-300 select-none">
            {camera.scale.toFixed(1)}×
          </div>
          <button
            type="button"
            onClick={() => applyZoomAt(1 / 1.38)}
            aria-label="Zoom out"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-white hover:bg-white/15 transition-colors"
          >
            <Minus className="h-4 w-4" />
          </button>
          <div className="my-0.5 h-px bg-white/15" />
          <button
            type="button"
            onClick={() => jumpToPreset("world")}
            aria-label="Reset view"
            title="รีเซ็ตมุมมองทั้งโลก"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-sky-200 hover:bg-white/15 transition-colors"
          >
            <LocateFixed className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom-Left Legend Pill */}
        <div className="hidden sm:flex absolute left-3.5 bottom-3.5 z-20 items-center gap-3 rounded-full border border-white/15 bg-slate-900/70 px-3.5 py-1.5 text-[11px] font-semibold text-slate-200 backdrop-blur-md">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_#38BDF8]" />
            <span>Hub เปิดเรียน</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>ผ่านครบ 100%</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Crown className="h-3 w-3 text-amber-400" />
            <span>Gold Medal</span>
          </span>
        </div>

        {/* Floating Quick Country Hover Tooltip (Desktop) */}
        <AnimatePresence>
          {hoveredCode && byCode.get(hoveredCode) && (
            <motion.div
              key={hoveredCode}
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.96 }}
              transition={{ duration: 0.14 }}
              className="pointer-events-none hidden md:flex absolute left-4 top-3 z-20 items-center gap-3 rounded-2xl border border-white/20 bg-slate-900/85 px-4 py-2.5 text-white shadow-xl backdrop-blur-md"
            >
              <svg viewBox="-13 -13 26 26" className="h-8 w-8 rounded-full ring-2 ring-white/40 shrink-0">
                {renderSvgFlag(hoveredCode)}
              </svg>
              <div>
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span>{byCode.get(hoveredCode)!.countryNameTh}</span>
                  <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] text-sky-200">
                    {byCode.get(hoveredCode)!.cefrRange}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300">
                  {geo.projectedHubs[hoveredCode]?.continentTh} · {byCode.get(hoveredCode)!.cityHub} ·{" "}
                  {byCode.get(hoveredCode)!.completedCount}/{byCode.get(hoveredCode)!.totalModules} ({byCode.get(hoveredCode)!.progressPct}%)
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Modern Premium Selected Country HUD Footer Card */}
      {activeNode ? (
        <motion.div
          key={activeNode.code}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="relative z-20 border-t border-white/10 bg-white px-5 py-4 sm:px-6 sm:py-5"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              {/* Flag Medallion with Progress Accent */}
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-slate-100 shadow-sm">
                <svg viewBox="-13 -13 26 26" className="h-9 w-9 rounded-full ring-1 ring-slate-200 shadow-xs">
                  {renderSvgFlag(activeNode.code)}
                </svg>
                {activeNode.medals.includes("gold") && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[10px] text-white shadow ring-2 ring-white">
                    ★
                  </span>
                )}
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                    {activeNode.countryNameTh} ({activeNode.countryNameEn})
                  </h3>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                      (THEME_PALETTE[activeNode.themeColor] || THEME_PALETTE.blue).pillText
                    }`}
                  >
                    {activeNode.code.toUpperCase()} · {activeNode.cefrRange}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Globe2 className="h-3.5 w-3.5" />
                    {geo.projectedHubs[activeNode.code]?.continentTh} · {activeNode.cityHub}
                  </span>
                </div>

                {activeNode.taglineTh && (
                  <p className="text-xs text-slate-600 line-clamp-1">{activeNode.taglineTh}</p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    {activeNode.completedCount}/{activeNode.totalModules} บทเรียน ({activeNode.progressPct}%)
                  </span>
                  {typeof activeNode.totalXpPossible === "number" && (
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-brand-primary">
                      <Sparkles className="h-3.5 w-3.5" />+{activeNode.totalXpPossible} XP
                    </span>
                  )}
                  {activeNode.medals.length > 0 && (
                    <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                      <Award className="h-3.5 w-3.5" />
                      {activeNode.medals.map((m) => m.toUpperCase()).join(" · ")}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => focusOnCountryPin(activeNode.code)}
                className="lingora-btn-secondary py-2.5 px-4 text-xs"
              >
                <LocateFixed className="h-3.5 w-3.5" />
                <span>ซูมดูตำแหน่ง</span>
              </button>
              <Link
                href={`/world-map/${encodeURIComponent(activeNode.code)}`}
                onClick={(e) => {
                  if (onOpenCountry) {
                    e.preventDefault();
                    openHub(activeNode.code);
                  }
                }}
                className={`inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r ${
                  (THEME_PALETTE[activeNode.themeColor] || THEME_PALETTE.blue).gradient
                } px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md transition-all hover:brightness-110 active:scale-[0.98]`}
              >
                <span>เข้าสู่บทเรียน {activeNode.countryNameTh} ({activeNode.cityHub})</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Slim Modern Progress Bar inside Preview Card */}
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${activeNode.progressPct}%` }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className={`h-full rounded-full bg-gradient-to-r ${
                (THEME_PALETTE[activeNode.themeColor] || THEME_PALETTE.blue).gradient
              }`}
            />
          </div>
        </motion.div>
      ) : (
        <div className="relative z-20 border-t border-white/10 bg-white px-5 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-50 border border-sky-200 text-sky-600">
                <MousePointerClick className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  คลิกเลือกประเทศบนแผนที่เพื่อดูรายละเอียดและเริ่มเรียน
                </h3>
                <p className="text-xs text-slate-500">
                  คลิก 1 ครั้งเพื่อเลือกประเทศ · คลิกซ้ำหรือกดปุ่มเข้าสู่บทเรียนเพื่อเริ่มเรียนภาษานั้นโดยตรง
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 shrink-0">
              {countries.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => onSelectCountry(c.code)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-sky-400 hover:bg-sky-50 hover:text-sky-700 transition-colors"
                >
                  <svg viewBox="-13 -13 26 26" className="h-4 w-4 rounded-full shrink-0">
                    {renderSvgFlag(c.code)}
                  </svg>
                  <span>{c.code.toUpperCase()}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
