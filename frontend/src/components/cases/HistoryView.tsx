"use client";

import { format } from "date-fns";
import {
  BookOpen,
  Calendar,
  ExternalLink,
  GitBranch,
  History as HistoryIcon,
  Repeat,
  Wrench,
} from "lucide-react";
import type { HistoryResponse, ReferenceCaseResponse } from "@/types/api";
import { AnimatedNumber, ProvenanceBadge } from "./CasePrimitives";

export function HistoryView({
  history,
  recurrenceCount,
  approachResearch = [],
  onJumpToSimulate,
}: {
  history?: HistoryResponse;
  recurrenceCount: number;
  approachResearch?: ReferenceCaseResponse[];
  onJumpToSimulate?: () => void;
}) {
  const incidents = [...(history?.historical_incidents || [])].sort(
    (a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime()
  );
  const intervals = history?.recurrence_intervals || [];
  const avgRecurrenceDays = intervals.length
    ? Math.round(intervals.reduce((s, d) => s + d, 0) / intervals.length)
    : 0;

  return (
    <div className="space-y-6">
      {/* Top KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-[#DDE2DA] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Historical Incidents
            </span>
            <ProvenanceBadge truth="SYNTHETIC_DATA" />
          </div>
          <div className="mt-2 text-3xl font-bold text-[#111827]">
            <AnimatedNumber value={incidents.length || recurrenceCount || 0} />
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            Supplied synthetic sequence (2024–2025)
          </p>
        </div>

        <div className="rounded-xl border border-[#DDE2DA] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Past Reactive Interventions
            </span>
            <ProvenanceBadge truth="SYNTHETIC_DATA" />
          </div>
          <div className="mt-2 text-3xl font-bold text-[#1D4ED8]">
            <AnimatedNumber
              value={incidents.filter((i) => Boolean(i.intervention_taken)).length}
            />
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            All four achieved temporary relief only
          </p>
        </div>

        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/70 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B45309]">
              Mean Recurrence Window
            </span>
            <Repeat className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
          </div>
          <div className="mt-2 text-3xl font-bold text-[#B45309]">
            <AnimatedNumber value={avgRecurrenceDays} suffix="d" />
          </div>
          <p className="mt-1 text-xs text-[#92400E]">
            Range: {intervals.length ? `${Math.min(...intervals)}–${Math.max(...intervals)} days` : "N/A"}
          </p>
        </div>
      </div>

      {/* SECTION A: Existing Case History */}
      <section className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EEF1EC]">
          <div>
            <div className="flex items-center gap-2">
              <HistoryIcon className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#111827]">
                A. Existing Case History — Aundh-Baner
              </h2>
              <ProvenanceBadge truth="SYNTHETIC_DATA" />
            </div>
            <p className="text-xs text-[#64748B] mt-1">
              Chronological synthetic records preserved verbatim; explicitly distinguished from verified real-world field logs.
            </p>
          </div>
        </div>

        {incidents.length > 0 ? (
          <div className="mt-6 relative border-l-2 border-[#DDE2DA] ml-3 pl-6 space-y-6">
            {incidents.map((inc) => (
              <div key={inc.incident_id} className="relative">
                <div className="absolute -left-[31px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-[#1D4ED8] bg-white" />

                <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4]/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="inline-flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                      <span className="font-mono text-xs font-bold text-[#111827]">
                        {format(new Date(inc.occurred_at), "yyyy-MM-dd")}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {typeof inc.recurrence_after_days === "number" && (
                        <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#B45309]">
                          Recurred in {inc.recurrence_after_days} days
                        </span>
                      )}
                      <ProvenanceBadge truth={inc.data_truth} />
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-[#111827]">{inc.title}</h3>
                  {inc.description && (
                    <p className="text-xs text-[#4B5563] mt-1">{inc.description}</p>
                  )}

                  <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-[#DDE2DA] text-xs">
                    <div className="flex items-start gap-2">
                      <Wrench className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
                          Intervention Taken
                        </span>
                        <span className="font-semibold text-[#111827]">
                          {inc.intervention_taken || "None recorded"}
                        </span>
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
                        Reported Outcome
                      </span>
                      <span className="text-[#374151]">
                        {inc.intervention_outcome || "Not documented"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 text-xs text-[#64748B] italic">
            No historical incidents recorded for this case.
          </div>
        )}

        {/* Temporary Relief vs Lasting Resolution */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 pt-5 border-t border-[#EEF1EC]">
          <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2]/60 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#991B1B] mb-1.5">
              Why Reactive Maintenance Failed
            </h4>
            <p className="text-xs text-[#7F1D1D] leading-relaxed">
              Emergency pumping (45d recurrence), drain cleaning (90d), minor debris repair (120d),
              and seasonal desilting (180d) cleared symptoms without increasing hydraulic cross-section
              or surface inlet capture capacity.
            </p>
          </div>
          <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA]/70 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F766E] mb-1.5">
              Implication for Intervention Selection
            </h4>
            <p className="text-xs text-[#115E59] leading-relaxed">
              Lasting resolution requires structural hydraulic upgrades (capacity upgrade, additional
              inlets, flow diversion, or road regrading) rather than repeating cleaning alone.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION B: External Comparable-Solutions Research */}
      <section className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EEF1EC]">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#111827]">
                B. External Comparable-Solutions Research
              </h2>
              <ProvenanceBadge truth="EVIDENCE" />
            </div>
            <p className="text-xs text-[#64748B] mt-1">
              Verified municipal standards and peer-city urban stormwater reports retrieved via web search.
            </p>
          </div>
        </div>

        {approachResearch.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {approachResearch.map((ref) => (
              <article
                key={ref.reference_id}
                className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4]/70 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md border border-[#BFDBFE] bg-[#EFF4FF] px-2 py-0.5 text-[10px] font-bold text-[#1D4ED8]">
                      {ref.city}
                      {ref.country ? `, ${ref.country}` : ""}
                    </span>
                    <span className="text-[11px] font-mono text-[#64748B]">
                      {ref.duration_reported || "Reference"}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-[#111827] leading-snug">
                    {ref.source_reference || ref.intervention}
                  </h3>
                  <div className="text-[11px] text-[#64748B]">{ref.context}</div>

                  {ref.description && (
                    <p className="text-xs text-[#374151] leading-relaxed">
                      {ref.description}
                    </p>
                  )}

                  {ref.reported_outcome && (
                    <div className="text-xs text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] rounded-lg px-3 py-2">
                      <strong>Reported outcome:</strong> {ref.reported_outcome}
                    </div>
                  )}

                  {ref.applicability_notes && (
                    <div className="text-xs text-[#4B5563]">
                      <strong className="text-[#111827]">Relevance to Aundh-Baner:</strong>{" "}
                      {ref.applicability_notes}
                    </div>
                  )}
                </div>

                {ref.source_url && (
                  <div className="pt-2 border-t border-[#DDE2DA] flex items-center justify-between gap-2">
                    <span className="text-[10px] text-[#64748B] truncate">
                      {ref.limitations || "Verified external publication"}
                    </span>
                    <a
                      href={ref.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline shrink-0"
                    >
                      View Source
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-[#DDE2DA] bg-[#F6F7F4] p-6 text-xs text-[#64748B]">
            External research has not been completed or loaded for this problem type.
          </div>
        )}
      </section>

      {/* SECTION C: Transferable Intervention Ideas */}
      <section className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#111827]">
                C. Transferable Interventions for Aundh-Baner
              </h2>
            </div>
            <p className="text-xs text-[#4B5563] mt-1 max-w-2xl">
              Combining CPHEEO catchment sizing with blue-green surface retention suggests evaluating
              Drain Capacity Upgrade, Additional Inlets, Flow Diversion, and Road Regrading side-by-side.
            </p>
          </div>
          {onJumpToSimulate && (
            <button
              type="button"
              onClick={onJumpToSimulate}
              className="rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              Simulate Options →
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
