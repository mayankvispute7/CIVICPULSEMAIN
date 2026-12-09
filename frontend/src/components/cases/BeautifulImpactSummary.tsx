"use client";

import { useState } from "react";
import { Users, Map as MapIcon, AlertTriangle } from "lucide-react";
import { AnimatedNumber, ProvenanceBadge } from "./CasePrimitives";

export function BeautifulImpactSummary({
  summary,
  complaintCountOverride,
  spatialRadiusOverride,
  severityOverride,
  categoriesOverride,
}: {
  summary: string;
  complaintCountOverride?: number;
  spatialRadiusOverride?: number;
  severityOverride?: Record<string, number>;
  categoriesOverride?: string[];
}) {
  const [showAllCats, setShowAllCats] = useState(false);

  const complaintsMatch = summary?.match(/(\d+)\s+complaints/i);
  const areaMatch = summary?.match(/over\s+([\d.]+)\s*m/i);

  const categoriesStr = summary?.match(/Categories:\s+(.*?)\./i)?.[1];
  const parsedCategories = categoriesStr
    ? categoriesStr.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  let parsedSeverities: Record<string, number> | null = null;
  try {
    const severityStr = summary?.match(/Severity distribution:\s+(\{.*?\})/i)?.[1];
    if (severityStr) {
      parsedSeverities = JSON.parse(severityStr.replace(/'/g, '"'));
    }
  } catch {
    parsedSeverities = null;
  }

  const complaintCount =
    complaintCountOverride ?? (complaintsMatch ? parseInt(complaintsMatch[1], 10) : 0);
  const areaValue =
    spatialRadiusOverride ?? (areaMatch ? parseFloat(areaMatch[1]) : 0);
  const severities = severityOverride || parsedSeverities;
  const categories =
    categoriesOverride && categoriesOverride.length > 0
      ? categoriesOverride
      : parsedCategories;

  if (!complaintCount && !areaValue && !severities) {
    return (
      <p className="text-sm text-[#4B5563] leading-relaxed">
        {summary || "No impact summary available."}
      </p>
    );
  }

  const severityLevels = [
    {
      label: "Critical",
      key: "CRITICAL",
      text: "text-[#B91C1C]",
      bg: "bg-[#FEF2F2]",
      border: "border-[#FECACA]",
      bar: "bg-[#DC2626]",
    },
    {
      label: "High",
      key: "HIGH",
      text: "text-[#B45309]",
      bg: "bg-[#FFFBEB]",
      border: "border-[#FDE68A]",
      bar: "bg-[#D97706]",
    },
    {
      label: "Medium",
      key: "MEDIUM",
      text: "text-[#1D4ED8]",
      bg: "bg-[#EFF4FF]",
      border: "border-[#BFDBFE]",
      bar: "bg-[#2563EB]",
    },
    {
      label: "Low",
      key: "LOW",
      text: "text-[#0F766E]",
      bg: "bg-[#F0FDFA]",
      border: "border-[#99F6E4]",
      bar: "bg-[#0F766E]",
    },
  ];

  const totalSev = severities
    ? Object.values(severities).reduce((a, b) => a + Number(b || 0), 0)
    : 0;

  const visibleCategories = showAllCats ? categories : categories.slice(0, 12);

  return (
    <div className="space-y-5">
      {/* Top Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-4 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-lg bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-[#B91C1C]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-2xl font-bold text-[#111827]">
              <AnimatedNumber value={complaintCount} />
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Total Complaints
              </span>
              <ProvenanceBadge truth="REAL_DATA" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-4 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-lg bg-[#EFF4FF] border border-[#BFDBFE] flex items-center justify-center shrink-0">
            <MapIcon className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-2xl font-bold text-[#111827]">
              <AnimatedNumber value={Math.round(areaValue)} suffix="m" />
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Affected Area
              </span>
              <ProvenanceBadge truth="MODEL_ESTIMATION" />
            </div>
          </div>
        </div>
      </div>

      {/* Severity Distribution */}
      {severities && (
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
              Severity Breakdown
            </h4>
            <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
              Sum = {totalSev}
            </span>
          </div>

          {/* Stacked proportional bar */}
          {totalSev > 0 && (
            <div className="h-2 w-full rounded-full bg-[#EEF1EC] overflow-hidden flex mb-3">
              {severityLevels.map((lvl) => {
                const cnt = Number(severities[lvl.key] || 0);
                if (!cnt) return null;
                return (
                  <div
                    key={lvl.key}
                    className={lvl.bar}
                    style={{ width: `${(cnt / totalSev) * 100}%` }}
                    title={`${lvl.label}: ${cnt}`}
                  />
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {severityLevels.map((level) => {
              const count = Number(severities?.[level.key] || 0);
              return (
                <div
                  key={level.key}
                  className={`${level.bg} ${level.border} border p-3 rounded-xl text-center`}
                >
                  <div className={`text-xl font-bold ${level.text}`}>
                    <AnimatedNumber value={count} />
                  </div>
                  <div className={`text-[10px] uppercase tracking-wider font-bold ${level.text} mt-0.5`}>
                    {level.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Categories / Reported Issues */}
      {categories.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#4B5563] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-[#B45309]" aria-hidden="true" />
              Reported Issue Signals ({categories.length})
            </h4>
            {categories.length > 12 && (
              <button
                type="button"
                onClick={() => setShowAllCats((v) => !v)}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                {showAllCats ? "Show fewer" : `Show all ${categories.length}`}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {visibleCategories.map((cat, idx) => (
              <span
                key={idx}
                className="px-2.5 py-1 rounded-md border border-[#DDE2DA] bg-[#F6F7F4] text-xs text-[#374151] font-medium"
              >
                {cat.replace(/_/g, " ")}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
