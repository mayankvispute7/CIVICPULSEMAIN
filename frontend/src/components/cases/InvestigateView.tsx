"use client";

import { MapPin, Clock, Layers, Radio, ArrowRight } from "lucide-react";
import { CaseCompleteResponse } from "@/types/api";
import {
  IntelligenceProgressStrip,
  IntelligenceStep,
  ProvenanceBadge,
  resolveCanonicalCaseTitle,
} from "./CasePrimitives";
import { FailureChainAnimated } from "./FailureChainAnimated";
import { BeautifulImpactSummary } from "./BeautifulImpactSummary";
import { FingerprintCard } from "./FingerprintCard";
import { EvidenceLedger } from "./EvidenceLedger";

export function InvestigateView({
  caseComplete,
  onNavigateTab,
}: {
  caseComplete: CaseCompleteResponse;
  onNavigateTab?: (tabId: string) => void;
}) {
  const {
    case: caseData,
    cluster,
    site,
    complaints = [],
    evidence = [],
    failure_hypothesis: hypotheses = [],
    history,
  } = caseComplete;
  const historicalIncidents = history?.historical_incidents || [];

  const displayTitle = resolveCanonicalCaseTitle(caseData.title, caseData.failure_type);
  const leadHyp = hypotheses[0];
  const confClusterPct = Math.round((caseData.confidence || 0) * 100);
  const confHypPct = leadHyp ? Math.round(leadHyp.confidence * 100) : 0;

  const steps: IntelligenceStep[] = [
    {
      id: "complaints",
      message: "Matching related complaints...",
      result: `${complaints.length} complaints in ${Math.round(cluster?.spatial_radius_m || 1270)}m`,
      sourceLabel: "Complaint records",
      targetAnchor: "reported-issues",
    },
    {
      id: "history",
      message: "Checking historical incidents...",
      result: `${historicalIncidents.length} synthetic records found`,
      sourceLabel: "Historical table",
      targetAnchor: "fingerprint",
    },
    {
      id: "rainfall",
      message: "Examining rainfall correlation...",
      result: "Monsoon clustering tagged",
      sourceLabel: "Evidence ledger",
      targetAnchor: "evidence-ledger",
    },
    {
      id: "terrain",
      message: "Analysing terrain evidence...",
      result: "Depression + runoff screened",
      sourceLabel: "EO / terrain note",
      targetAnchor: "failure-chain",
    },
    {
      id: "drainage",
      message: "Screening drainage capacity...",
      result: `Cluster ${confClusterPct}% · Hyp ${confHypPct}%`,
      sourceLabel: "Failure fingerprint",
      targetAnchor: "fingerprint",
    },
    {
      id: "hypothesis",
      message: "Preparing causal chain screen...",
      result: `${(caseData.failure_chain || []).length || 7} chain stages mapped`,
      sourceLabel: "Failure chain",
      targetAnchor: "failure-chain",
    },
  ];

  const handleAnchor = (anchorId: string) => {
    const el = document.getElementById(anchorId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const spanStart = cluster?.time_range_start
    ? new Date(cluster.time_range_start).toLocaleDateString("en-IN", { dateStyle: "medium" })
    : "Not recorded";
  const spanEnd = cluster?.time_range_end
    ? new Date(cluster.time_range_end).toLocaleDateString("en-IN", { dateStyle: "medium" })
    : "Not recorded";

  return (
    <div className="space-y-6">
      {/* Header strip */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
            <span>Stage 2 · Technical Investigation</span>
            <ProvenanceBadge truth={caseData.data_truth} />
          </div>
          <h2 className="text-xl font-bold text-[#111827] mt-1 tracking-tight">
            {displayTitle} — Failure Pattern &amp; Evidence Audit
          </h2>
          <p className="text-sm text-[#4B5563] mt-0.5 max-w-3xl">
            Inspect spatial extent, severity distribution, drainage failure fingerprint, causal screening chain, and every evidence item with its source and limitations.
          </p>
        </div>

        {onNavigateTab && (
          <button
            type="button"
            onClick={() => onNavigateTab("HISTORY")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
          >
            Review Historical Intelligence
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Compact Intelligence Screening Progress */}
      <IntelligenceProgressStrip
        steps={steps}
        mode="DEMO"
        title="Investigation Screening Sequence"
        onSelectTarget={handleAnchor}
      />

      {/* Sequential Animated Failure Chain */}
      <div id="failure-chain">
        <FailureChainAnimated chain={caseData.failure_chain || []} />
      </div>

      {/* Balanced 2-Column Investigation Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Impact, Spatial/Infrastructure Context & Complaint Signals */}
        <div className="lg:col-span-6 space-y-6">
          <div id="reported-issues">
            <BeautifulImpactSummary
              summary={caseData.impact_summary || ""}
              complaintCountOverride={complaints.length || cluster?.complaint_count}
              spatialRadiusOverride={cluster?.spatial_radius_m}
              severityOverride={cluster?.severity_distribution}
              categoriesOverride={cluster?.categories}
            />
          </div>

          {/* Spatial Extent, Temporal Span & Infrastructure Context */}
          <section className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#EEF1EC] pb-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                Spatial, Temporal &amp; Infrastructure Context
              </h3>
              <ProvenanceBadge truth={site?.data_truth || "MODEL_ESTIMATION"} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-[#64748B] font-semibold uppercase tracking-wider text-[10px]">
                  <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                  Corridor &amp; Coordinates
                </div>
                <div className="font-semibold text-[#111827]">
                  {site?.site_label || "Aundh-Baner Corridor"}
                </div>
                <div className="font-mono text-[11px] text-[#4B5563]">
                  {cluster?.centroid_lat?.toFixed(4) ?? site?.latitude?.toFixed(4) ?? "—"},{" "}
                  {cluster?.centroid_lon?.toFixed(4) ?? site?.longitude?.toFixed(4) ?? "—"} · Radius{" "}
                  {Math.round(cluster?.spatial_radius_m || 1270)}m
                </div>
              </div>

              <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-[#64748B] font-semibold uppercase tracking-wider text-[10px]">
                  <Clock className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                  Cluster Temporal Window
                </div>
                <div className="font-semibold text-[#111827]">
                  {spanStart} — {spanEnd}
                </div>
                <div className="text-[11px] text-[#4B5563]">
                  Corridor Ward: <span className="font-medium text-[#111827]">{site?.ward || "Aundh-Baner"}</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#DDE2DA] bg-[#FBFCFA] p-4 text-xs text-[#374151] leading-relaxed">
              <span className="font-semibold text-[#111827]">Stormwater Context: </span>
              Complaints cluster along Baner market road and adjacent carriageways where rapid monsoon runoff concentrates into a low-lying road depression with suspected storm-drain constriction and silt accumulation. Structural CCTV inside the closed conduit has not yet been inspected.
            </div>
          </section>

          {/* Related Complaint Signals */}
          <section className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#EEF1EC] pb-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2">
                <Radio className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
                Related Complaint Signals ({complaints.length})
              </h3>
              <ProvenanceBadge truth="REAL_DATA" />
            </div>

            {complaints.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#DDE2DA] bg-[#F6F7F4] p-5 text-center text-xs text-[#64748B]">
                No individual complaint records linked in this response.
              </div>
            ) : (
              <div className="divide-y divide-[#EEF1EC] max-h-[340px] overflow-y-auto cp-scrollbar pr-1">
                {complaints.slice(0, 12).map((c) => (
                  <div key={c.complaint_id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            c.severity === "CRITICAL"
                              ? "bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]"
                              : c.severity === "HIGH"
                              ? "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                              : "bg-[#F3F4F6] text-[#374151] border border-[#D1D5DB]"
                          }`}
                        >
                          {c.severity}
                        </span>
                        <span className="text-xs font-semibold text-[#111827] truncate">
                          {c.title}
                        </span>
                      </div>
                      <p className="text-xs text-[#4B5563] mt-1 line-clamp-2">{c.description}</p>
                    </div>
                    <div className="shrink-0 text-right font-mono text-[10px] text-[#64748B]">
                      {c.reported_at
                        ? new Date(c.reported_at).toLocaleDateString("en-IN", { dateStyle: "short" })
                        : "—"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Fingerprint & Evidence Ledger */}
        <div className="lg:col-span-6 space-y-6">
          <FingerprintCard
            caseData={caseData}
            hypotheses={hypotheses}
            historicalCount={historicalIncidents.length}
          />
          <EvidenceLedger evidence={evidence} />
        </div>
      </div>
    </div>
  );
}
