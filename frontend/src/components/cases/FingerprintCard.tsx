"use client";

import { FailureCaseResponse, HypothesisResponse } from "@/types/api";
import { AlertTriangle, BarChart3, Activity, Lightbulb, ShieldAlert } from "lucide-react";
import { AnimatedNumber, ProvenanceBadge } from "./CasePrimitives";

function NestedValue({ val }: { val: unknown }) {
  if (typeof val !== "object" || val === null) {
    return (
      <span className="font-mono text-xs font-semibold text-[#111827]">
        {String(val)}
      </span>
    );
  }

  const entries = Object.entries(val as Record<string, unknown>);
  const truth = (val as Record<string, unknown>).data_truth as string | undefined;

  return (
    <div className="mt-1.5 space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {entries.map(([k, v]) => {
          if (k === "data_truth" || k === "data truth") return null;
          return (
            <div
              key={k}
              className="bg-white px-2.5 py-1 rounded-md text-[11px] border border-[#DDE2DA] flex gap-1.5 items-center"
            >
              <span className="text-[#64748B] font-medium">
                {k.replace(/_/g, " ")}:
              </span>
              <span className="text-[#111827] font-mono font-semibold">
                {String(v)}
              </span>
            </div>
          );
        })}
      </div>
      {truth && <ProvenanceBadge truth={truth} />}
    </div>
  );
}

export function FingerprintCard({
  caseData,
  hypotheses = [],
  historicalCount,
}: {
  caseData: FailureCaseResponse;
  hypotheses?: HypothesisResponse[];
  historicalCount?: number;
}) {
  const excludedKeys = ["summary", "case id", "case_id", "impact_summary", "data_truth"];
  const clusterConfPct = Math.round((caseData.confidence || 0) * 100);
  const leadHyp = hypotheses?.[0];
  const hypConfPct = leadHyp ? Math.round(leadHyp.confidence * 100) : null;
  const displayIncidents = historicalCount ?? caseData.recurrence_count ?? 0;

  return (
    <div id="fingerprint" className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-6">
      <div className="flex items-center justify-between border-b border-[#EEF1EC] pb-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
          Failure Fingerprint
        </h3>
        <ProvenanceBadge truth={caseData.data_truth} />
      </div>

      {/* Magnitude */}
      <div>
        <div className="flex items-center gap-2 mb-2.5 text-[#374151]">
          <BarChart3 className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider">Magnitude &amp; Confidence Audit</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-4">
            <div className="text-2xl font-bold text-[#111827]">
              <AnimatedNumber value={displayIncidents} />
            </div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mt-0.5">
              Historical Incidents
            </div>
            <div className="mt-2">
              <ProvenanceBadge truth="SYNTHETIC_DATA" />
            </div>
          </div>

          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF4FF]/70 p-4">
            <div className="text-2xl font-bold text-[#1D4ED8]">
              <AnimatedNumber value={clusterConfPct} suffix="%" />
            </div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1E3A8A] mt-0.5">
              Cluster Affinity Score
            </div>
            <div className="mt-2">
              <ProvenanceBadge truth="MODEL_ESTIMATION" />
            </div>
          </div>
        </div>

        <p className="mt-2.5 text-[11px] text-[#4B5563] leading-relaxed bg-[#F6F7F4] border border-[#EEF1EC] rounded-lg px-3 py-2">
          <strong>Audit note:</strong> Cluster affinity ({clusterConfPct}%) measures spatial/semantic report cohesion across 188 complaints; hypothesis screening ({hypConfPct ?? "--"}%) reflects drainage-capacity model fit. Both are <span className="font-mono">MODEL_ESTIMATION</span>.
        </p>
      </div>

      {/* Probable Characteristics */}
      <div>
        <div className="flex items-center gap-2 mb-2.5 text-[#374151]">
          <AlertTriangle className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider">Probable Characteristics</span>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {caseData.fingerprint ? (
            Object.entries(caseData.fingerprint)
              .filter(([k]) => !excludedKeys.includes(k.toLowerCase()))
              .map(([key, val]) => (
                <div
                  key={key}
                  className="p-3 rounded-xl border border-[#DDE2DA] bg-[#F6F7F4]/70"
                >
                  <span className="text-[#64748B] uppercase text-[10px] tracking-wider font-semibold block">
                    {key.replace(/_/g, " ")}
                  </span>
                  <NestedValue val={val} />
                </div>
              ))
          ) : (
            <div className="text-xs text-[#64748B] italic p-2">
              No structured fingerprint available.
            </div>
          )}
        </div>
      </div>

      {/* Leading Hypotheses */}
      {hypotheses && hypotheses.length > 0 && (
        <div className="pt-4 border-t border-[#EEF1EC] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#111827]">
              <Lightbulb className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Leading Hypotheses ({hypotheses.length})
              </span>
            </div>
            <ProvenanceBadge truth="MODEL_ESTIMATION" />
          </div>

          {hypotheses.map((hyp, i) => (
            <div
              key={hyp.hypothesis_id}
              className={`rounded-xl border p-4 ${
                i === 0
                  ? "border-[#FDE68A] bg-[#FFFBEB]/80"
                  : "border-[#DDE2DA] bg-[#F6F7F4]/70"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase text-[#64748B]">
                    {hyp.status}
                  </span>
                  <h4 className="text-sm font-bold text-[#111827] mt-0.5">{hyp.title}</h4>
                </div>
                <span className="rounded-md bg-white border border-[#DDE2DA] px-2 py-0.5 font-mono text-xs font-bold text-[#111827] tabular-nums shrink-0">
                  {Math.round(hyp.confidence * 100)}%
                </span>
              </div>

              {hyp.description && (
                <p className="mt-2 text-xs text-[#374151] leading-relaxed">
                  {hyp.description}
                </p>
              )}

              {hyp.limitations && hyp.limitations.length > 0 && (
                <div className="mt-2.5 pt-2.5 border-t border-black/5 text-[11px] text-[#4B5563] flex items-start gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Limitation: {hyp.limitations[0]}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
