"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  Globe2,
  Loader2,
  MapPin,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  WorldMapSvg,
  type WorldMapCountryNode,
} from "@/components/world-map/WorldMapSvg";
import { WORLD_DIFFICULTIES } from "@/lib/world-map/types";
import { tryRestoreSessionFromFirebase } from "@/lib/firebase/auth";
import type { UserProfile } from "@/types/lingora";

interface CountryCardData extends WorldMapCountryNode {
  taglineTh: string;
  taglineEn: string;
  totalXpPossible: number;
  avgAccuracy: number;
  examAccuracyPct: number | null;
}

interface WorldMapPayload {
  user: UserProfile;
  countries: CountryCardData[];
  stats: {
    totalCountries: number;
    totalModules: number;
    totalCompletedModules: number;
    totalMedals: number;
    globalRecommendedDifficulty: string;
  };
}

const CARD_ACCENT: Record<CountryCardData["themeColor"], { bar: string; ring: string; softBg: string }> = {
  blue: { bar: "bg-gradient-to-r from-blue-500 to-indigo-600", ring: "ring-blue-500/35 border-blue-400", softBg: "from-blue-50 to-indigo-50" },
  violet: { bar: "bg-gradient-to-r from-violet-500 to-purple-600", ring: "ring-violet-500/35 border-violet-400", softBg: "from-violet-50 to-purple-50" },
  mint: { bar: "bg-gradient-to-r from-emerald-500 to-teal-600", ring: "ring-emerald-500/35 border-emerald-400", softBg: "from-emerald-50 to-teal-50" },
  amber: { bar: "bg-gradient-to-r from-amber-400 to-orange-500", ring: "ring-amber-500/35 border-amber-400", softBg: "from-amber-50 to-orange-50" },
  pink: { bar: "bg-gradient-to-r from-pink-500 to-rose-600", ring: "ring-pink-500/35 border-pink-400", softBg: "from-pink-50 to-rose-50" },
};

export default function WorldMapPage() {
  const router = useRouter();
  const [data, setData] = useState<WorldMapPayload | null>(null);
  const [regionFilter, setRegionFilter] = useState<string>("ALL");
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      let res = await fetch("/api/world-map", { cache: "no-store" });
      if (res.status === 401) {
        const restored = await tryRestoreSessionFromFirebase();
        if (restored) {
          res = await fetch("/api/world-map", { cache: "no-store" });
        }
      }
      if (res.status === 401) {
        router.replace("/login?next=/world-map");
        return null;
      }
      return (await res.json()) as WorldMapPayload;
    })()
      .then((payload) => {
        if (payload?.countries) {
          setData(payload);
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  const regions = ["ALL", "Europe", "East Asia", "Southeast Asia"];
  const visibleCountries =
    regionFilter === "ALL"
      ? data.countries
      : data.countries.filter((c) => c.regionLabel === regionFilter);

  const recommendedDiff =
    WORLD_DIFFICULTIES.find((d) => d.id === data.stats.globalRecommendedDifficulty) ||
    WORLD_DIFFICULTIES[0];

  return (
    <AppShell user={data.user}>
      <div className="space-y-6">
        {/* Hero Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-secondarySoft px-3 py-1 text-xs font-bold text-brand-secondary">
              <Globe2 className="h-3.5 w-3.5" />
              <span>WORLD MAP · ADVANCED LANGUAGE TRACK (B2–C2)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
              แผนที่โลก — เรียนภาษาขั้นสูงเชิงลึก
            </h1>
            <p className="text-sm text-brand-muted max-w-2xl">
              เส้นทางการเรียนรู้ใหม่ที่แยกจากหลักสูตรพื้นฐานโดยสิ้นเชิง เจาะลึกไวยากรณ์ระดับสูง สำนวนเจ้าของภาษา สถานการณ์จำลองจริง การอ่านบทความ การฟังความเร็วธรรมชาติ และการเขียนทางการครบทั้ง 8 ภาษา
            </p>
          </div>
          <Link href="/learn" className="lingora-btn-secondary shrink-0 text-xs">
            ← สลับกลับ Curriculum พื้นฐาน
          </Link>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <div className="rounded-2xl border border-brand-border bg-white p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
              <span>ประเทศและศูนย์ภาษา</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-primarySoft text-brand-primary">
                <MapPin className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-brand-text">
              {data.stats.totalCountries} Hubs
            </div>
            <p className="text-[11px] text-brand-muted mt-1">เนื้อหาใหม่ไม่ซ้ำหลักสูตรเดิม</p>
          </div>
          <div className="rounded-2xl border border-brand-border bg-white p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
              <span>ความคืบหน้ารวม</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-mintSoft text-brand-mint">
                <Target className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-brand-text">
              {data.stats.totalCompletedModules} / {data.stats.totalModules}
            </div>
            <Progress
              value={Math.round(
                (data.stats.totalCompletedModules / Math.max(1, data.stats.totalModules)) * 100
              )}
              className="mt-2.5 h-2"
              indicatorClassName="bg-gradient-to-r from-emerald-500 to-teal-500"
            />
          </div>
          <div className="rounded-2xl border border-brand-border bg-white p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
              <span>เหรียญความเชี่ยวชาญ</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-amberSoft text-[#D97706]">
                <Award className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-brand-text">
              {data.stats.totalMedals} Medals
            </div>
            <p className="text-[11px] text-brand-muted mt-1">Bronze · Silver · Gold · Diamond</p>
          </div>
          <div className="rounded-2xl border border-brand-border bg-white p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
              <span>ระดับที่ระบบแนะนำ</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-secondarySoft text-brand-secondary">
                <Sparkles className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 text-lg font-bold text-brand-secondary">
              {recommendedDiff.label}
            </div>
            <p className="text-[11px] text-brand-muted mt-0.5">
              {recommendedDiff.cefr} · {recommendedDiff.xpMultiplier}x XP
            </p>
          </div>
        </div>

        {/* Realistic Interactive World Map */}
        <WorldMapSvg
          countries={data.countries}
          selectedCode={selectedCode}
          onSelectCountry={(code) => setSelectedCode(code)}
          onOpenCountry={(code) => router.push(`/world-map/${encodeURIComponent(code)}`)}
        />

        {/* Adaptive Difficulty Guide Strip */}
        <div className="lingora-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-muted">
            <Zap className="h-3.5 w-3.5 text-brand-primary" />
            <span>ระบบปรับระดับความยากอัตโนมัติ (Adaptive Difficulty Tiers)</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {WORLD_DIFFICULTIES.map((diff) => (
              <div
                key={diff.id}
                className={`rounded-2xl border p-3.5 space-y-1 ${diff.colorClass}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">{diff.label}</span>
                  <span className="font-mono text-[10px] font-bold">{diff.cefr}</span>
                </div>
                <p className="text-[11px] opacity-90">{diff.descriptionTh}</p>
                <div className="font-mono text-[10px] font-bold pt-1">
                  ตัวคูณ XP: {diff.xpMultiplier}x · เกณฑ์ผ่าน {diff.passScore}%
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Country Cards Directory */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-brand-text">
              เลือกประเทศเพื่อเริ่มบทเรียนขั้นสูง
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {regions.map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setRegionFilter(reg)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                    regionFilter === reg
                      ? "bg-brand-primary text-white border-brand-primary"
                      : "bg-white text-brand-text border-brand-border hover:bg-brand-bg"
                  }`}
                >
                  {reg === "ALL" ? "ทุกภูมิภาค" : reg}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {visibleCountries.map((country) => {
              const accent = CARD_ACCENT[country.themeColor] || CARD_ACCENT.blue;
              const isSelected = selectedCode === country.code;
              return (
                <Link
                  key={country.code}
                  href={`/world-map/${country.code}`}
                  onMouseEnter={() => setSelectedCode(country.code)}
                  className={`group rounded-2xl border bg-white p-5 flex flex-col justify-between gap-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg ${
                    isSelected ? `ring-2 ${accent.ring}` : "border-brand-border"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${accent.softBg} border border-slate-200/70 text-2xl shadow-xs group-hover:scale-105 transition-transform`}>
                          {country.flag}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 truncate">
                            {country.countryNameTh}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {country.countryNameEn} · {country.cityHub}
                          </div>
                        </div>
                      </div>
                      <Badge variant="violet" className="font-mono text-[10px] shrink-0">
                        {country.cefrRange}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {country.taglineTh}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="text-slate-700">
                        {country.completedCount}/{country.totalModules} บทเรียน ({country.progressPct}%)
                      </span>
                      <span className="font-mono font-bold text-brand-primary">
                        +{country.totalXpPossible} XP
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${accent.bar}`}
                        style={{ width: `${country.progressPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex flex-wrap items-center gap-1">
                        {country.medals.length > 0 ? (
                          country.medals.map((m) => (
                            <span
                              key={m}
                              className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700"
                            >
                              <Award className="h-2.5 w-2.5" /> {m}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-slate-400">7 บทเรียนเรียงลำดับ</span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-primary group-hover:translate-x-0.5 transition-transform">
                        เปิด <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
