"use client";

import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  HelpCircle,
  MapPin,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type { CaseCompleteResponse } from "@/types/api";
import {
  AnimatedNumber,
  ProvenanceBadge,
  resolveCanonicalCaseTitle,
} from "./CasePrimitives";

interface UnderstandViewProps {
  completeData: CaseCompleteResponse;
  completedStagesCount: number;
  totalStages: number;
  onStartInvestigation: () => void;
  onJumpToStage: (stageId: string) => void;
}

export function UnderstandView({
  completeData,
  completedStagesCount,
  totalStages,
  onStartInvestigation,
  onJumpToStage,
}: UnderstandViewProps) {
  const { case: caseData, cluster, site, complaints, evidence, failure_hypothesis, history, prediction } =
    completeData;

  const canonicalTitle = resolveCanonicalCaseTitle(caseData.title, caseData.failure_type);
  const complaintTotal = complaints?.length || cluster?.complaint_count || 0;
  const spatialRadius = Math.round(cluster?.spatial_radius_m || 0);
  const sev = (cluster?.severity_distribution || {}) as Record<string, number>;
  const criticalCount = sev.CRITICAL || 0;
  const highCount = sev.HIGH || 0;
  const histCount = history?.historical_incidents?.length ?? caseData.recurrence_count ?? 0;
  const clusterConfPct = Math.round((caseData.confidence || 0) * 100);
  const leadHypothesis = failure_hypothesis?.[0];
  const hypothesisConfPct = leadHypothesis ? Math.round(leadHypothesis.confidence * 100) : null;
  const screeningRiskPct = prediction
    ? Math.round((prediction as { current_risk_score?: number }).current_risk_score! * 100)
    : null;

  return (
    <div className="space-y-6">
      {/* Executive Investigation Brief Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#DDE2DA] bg-white shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EFF4FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                  <Compass className="h-3 w-3" aria-hidden="true" />
                  Stage 01 · Case Overview
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-[#DDE2DA] bg-[#F6F7F4] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#374151]">
                  {caseData.status}
                </span>
                <ProvenanceBadge truth={caseData.data_truth} />
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
                {canonicalTitle}
              </h2>

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4B5563]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                  {site?.site_label || "Aundh-Baner Ward, Pune"}
                </span>
                {typeof cluster?.centroid_lat === "number" &&
                  typeof cluster?.centroid_lon === "number" && (
                    <span className="font-mono text-[11px] text-[#64748B]">
                      {cluster.centroid_lat.toFixed(4)}° N, {cluster.centroid_lon.toFixed(4)}° E
                    </span>
                  )}
                {caseData.title !== canonicalTitle && (
                  <span className="text-[11px] text-[#64748B]">
                    Cluster source label: <span className="font-mono">{cluster?.title}</span> (classified{" "}
                    <span className="font-mono">{caseData.failure_type}</span>)
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm text-[#374151] leading-relaxed max-w-2xl">
                {leadHypothesis?.description ||
                  "Spatial-temporal clustering indicates recurring stormwater accumulation across the Aundh-Baner corridor, accompanied by traffic disruption, blocked inlets, and repeated short-term drainage interventions."}
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-[#EEF1EC] flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onStartInvestigation}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors cursor-pointer"
                >
                  Open Failure Investigation
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToStage("SIMULATE")}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] hover:bg-[#EEF1EC] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#111827] transition-colors cursor-pointer"
                >
                  Compare Interventions
                </button>
              </div>
              <div className="text-xs text-[#64748B] tabular-nums">
                Workflow progress:{" "}
                <strong className="text-[#111827]">
                  {completedStagesCount} / {totalStages}
                </strong>{" "}
                stages active
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 relative min-h-[200px] lg:min-h-full border-t lg:border-t-0 lg:border-l border-[#DDE2DA] bg-[#0F172A]">
            <Image
              src="/images/civic-aerial-hero.jpg"
              alt="Aerial corridor context for municipal stormwater and road infrastructure"
              fill
              sizes="(max-width: 1024px) 100vw, 33vw"
              className="object-cover object-center opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/35 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 text-white">
              <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
                Primary Investigation Anchor
              </div>
              <div className="mt-1 text-sm font-bold leading-snug">
                {criticalCount} Critical · {highCount} High Severity Reports
              </div>
              <div className="mt-1 text-[11px] text-slate-300">
                {evidence?.length || 0} evidence items · {histCount} synthetic prior incidents
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Metric Strip (Explicit Provenance per Metric) */}
      <section aria-label="Case key indicators" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#DDE2DA] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Complaint Volume
            </span>
            <ProvenanceBadge truth="REAL_DATA" />
          </div>
          <div className="mt-2 text-3xl font-bold text-[#111827]">
            <AnimatedNumber value={complaintTotal} />
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            Clustered citizen reports in Aundh-Baner
          </p>
        </div>

        <div className="rounded-xl border border-[#DDE2DA] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Affected Area Radius
            </span>
            <ProvenanceBadge truth="MODEL_ESTIMATION" />
          </div>
          <div className="mt-2 text-3xl font-bold text-[#111827]">
            <AnimatedNumber value={spatialRadius} suffix="m" />
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            DBSCAN cluster centroid-to-perimeter extent
          </p>
        </div>

        <div className="rounded-xl border border-[#DDE2DA] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Prior Incidents
            </span>
            <ProvenanceBadge truth="SYNTHETIC_DATA" />
          </div>
          <div className="mt-2 text-3xl font-bold text-[#B45309]">
            <AnimatedNumber value={histCount} />
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            2024–2025 synthetic recurrence sequence
          </p>
        </div>

        <div className="rounded-xl border border-[#DDE2DA] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Cluster vs Risk Score
            </span>
            <ProvenanceBadge truth="MODEL_ESTIMATION" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-[#1D4ED8]">
              <AnimatedNumber value={clusterConfPct} suffix="%" />
            </span>
            {screeningRiskPct !== null && (
              <span className="text-xs font-semibold text-[#B91C1C] tabular-nums">
                / {screeningRiskPct}% risk
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            Cluster affinity ({clusterConfPct}%) · Hypothesis ({hypothesisConfPct ?? "--"}%)
          </p>
        </div>
      </section>

      {/* Epistemic Distinction Ledger: Observed vs Estimated vs Assumed vs Hypotheses */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-[#EEF1EC] pb-3">
            <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
              Observed Facts &amp; Key Signals
            </h3>
            <ProvenanceBadge truth="EVIDENCE" />
          </div>

          <ul className="space-y-3 text-sm text-[#374151]">
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0F766E] shrink-0" />
              <span>
                <strong className="text-[#111827]">{complaintTotal} complaints</strong> concentrated within{" "}
                <strong className="text-[#111827]">{spatialRadius.toLocaleString()}m</strong> of{" "}
                {site?.site_label || "Aundh-Baner"}, spanning{" "}
                <span className="font-mono text-xs">
                  {cluster?.time_range_start?.slice(0, 10) || "2026"}
                </span>{" "}
                to{" "}
                <span className="font-mono text-xs">
                  {cluster?.time_range_end?.slice(0, 10) || "2026"}
                </span>
                .
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0F766E] shrink-0" />
              <span>
                Severity distribution:{" "}
                <strong className="text-[#B91C1C]">{criticalCount} Critical</strong>,{" "}
                <strong className="text-[#B45309]">{highCount} High</strong>,{" "}
                <strong>{sev.MEDIUM || 0} Medium</strong>, <strong>{sev.LOW || 0} Low</strong>.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0F766E] shrink-0" />
              <span>
                Waterlogging &amp; drainage failure signals (drainage, waterlogging, blocked inlets,
                flooding, runoff) co-occur with secondary road and traffic disruption reports.
              </span>
            </li>
          </ul>

          <div className="rounded-xl border border-[#EEF1EC] bg-[#F6F7F4] p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
                Model Estimates &amp; Assumptions
              </span>
              <ProvenanceBadge truth="ASSUMPTION" />
            </div>
            <p className="text-xs text-[#4B5563] leading-relaxed">
              Drainage screening estimates effective capacity at{" "}
              <span className="font-mono font-semibold text-[#111827]">0.56 m³/s</span> vs{" "}
              <span className="font-mono font-semibold text-[#111827]">1.20 m³/s</span> demand
              (ratio 0.67), assuming 30% blockage, 0.75 urban runoff coefficient, and ~30m DEM terrain
              resolution. These are screening estimates, not survey measurements.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#EEF1EC] pb-3">
              <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                Leading Hypothesis &amp; Unresolved Questions
              </h3>
              <ProvenanceBadge truth={leadHypothesis?.data_truth || "MODEL_ESTIMATION"} />
            </div>

            {leadHypothesis && (
              <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF4FF]/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1E3A8A]">
                    {leadHypothesis.title}
                  </span>
                  <span className="font-mono text-xs font-bold text-[#1D4ED8] tabular-nums">
                    {hypothesisConfPct}% screening confidence
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#1E3A8A]/90 leading-relaxed">
                  {leadHypothesis.description}
                </p>
              </div>
            )}

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2 flex items-center gap-1.5">
                <HelpCircle className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
                Unresolved Questions Requiring Field Verification
              </h4>
              <ul className="space-y-2 text-xs text-[#4B5563]">
                {(leadHypothesis?.limitations?.length
                  ? leadHypothesis.limitations
                  : [
                      "Actual storm drain cross-section and invert elevations not yet field-surveyed.",
                      "Upstream/downstream trunk connectivity and silt depth unconfirmed.",
                    ]
                ).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <ShieldAlert className="h-3.5 w-3.5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Recommended Next Action
              </div>
              <div className="text-xs font-semibold text-[#111827] mt-0.5">
                Inspect the sequential failure chain, evidence ledger, and historical recurrences before selecting an intervention.
              </div>
            </div>
            <button
              type="button"
              onClick={onStartInvestigation}
              className="shrink-0 rounded-lg bg-[#111827] hover:bg-[#1F2937] px-3 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              Investigate →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
