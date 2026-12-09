"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Database,
  Search,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  MapPin,
  Clock,
  BookOpen,
  ArrowRight,
  Loader2,
} from "lucide-react";
import {
  HistoricalIncidentResponse,
  InfrastructureMemoryResponse,
  LearningRecordResponse,
  OutcomeResponse,
  SiteResponse,
  VerificationResponse,
  WorkOrderResponse,
} from "@/types/api";
import { outcomesApi } from "@/services/api/outcomes";
import { AnimatedNumber, ProvenanceBadge } from "./CasePrimitives";

interface SearchMemoryItem {
  memory_id: string;
  site_id: string;
  title: string;
  summary?: string;
  location_label?: string;
  verified: boolean;
  verification_status: string;
  source_provenance?: string;
  total_complaints?: number;
  total_cases?: number;
  total_interventions?: number;
  total_recurrences?: number;
  successful_interventions?: Array<Record<string, unknown>>;
  failed_interventions?: Array<Record<string, unknown>>;
  learned_patterns?: string[];
  updated_at?: string;
}

export function MemoryView({
  caseId,
  memory,
  site,
  workOrder,
  verification,
  history = [],
  outcomes = [],
  learnings = [],
  baselineComplaints = 188,
  onRefresh,
  onNavigateLearn,
}: {
  caseId: string;
  memory?: InfrastructureMemoryResponse;
  site?: SiteResponse;
  workOrder?: WorkOrderResponse;
  verification?: VerificationResponse;
  history?: HistoricalIncidentResponse[];
  outcomes?: OutcomeResponse[];
  learnings?: LearningRecordResponse[];
  baselineComplaints?: number;
  onRefresh: () => Promise<void> | void;
  onNavigateLearn?: () => void;
}) {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const { data: searchRes, isFetching: searching } = useQuery({
    queryKey: ["memory-search", submittedQuery],
    queryFn: () => outcomesApi.searchMemories(submittedQuery),
  });

  const results = (searchRes?.results || []) as SearchMemoryItem[];

  const runSearch = async (q: string) => {
    setSubmittedQuery(q);
    await queryClient.invalidateQueries({ queryKey: ["memory-search", q] });
  };

  const handleSaveCurrent = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const saved = await outcomesApi.saveCaseToMemory(caseId, {
        reviewer: "municipal_lead_engineer",
        notes: "Consolidated from Aundh-Baner case workspace.",
      });
      await onRefresh();
      await runSearch(query);
      setFeedback({
        type: "success",
        text: saved.verified
          ? `Memory record verified and persisted (${saved.memory.memory_id.slice(0, 8)}…).`
          : `Saved provisional memory record (${saved.verification_status}). Approve Stage 7 human verification to mark VERIFIED.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to persist memory record.",
      });
    } finally {
      setSaving(false);
    }
  };

  const approvedLessons = learnings.filter((l) => l.learning_type === "verified_lesson");
  const isVerifiedReady = verification?.status === "VERIFIED";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
            <span>Stage 9 · Institutional Infrastructure Memory</span>
            <ProvenanceBadge truth={isVerifiedReady ? "VERIFIED" : "MODEL_ESTIMATION"} />
          </div>
          <h2 className="text-xl font-bold text-[#111827] mt-1 tracking-tight">
            Asset History, Verified Resolutions &amp; Cross-Case Retrieval
          </h2>
          <p className="text-sm text-[#4B5563] mt-0.5 max-w-3xl">
            Longitudinal corridor record storing verified problems, executed work orders, field evidence outcomes, recurrence intervals, and approved municipal engineering lessons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveCurrent}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Database className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            Update Infrastructure Memory
          </button>

          {onNavigateLearn && (
            <button
              type="button"
              onClick={onNavigateLearn}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              What Did We Learn?
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {!isVerifiedReady && (
        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E] flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong className="text-[#78350F]">Verification Gate Active: </strong>
            Records enter Infrastructure Memory as <strong>PROVISIONAL / UNVERIFIED</strong> until Stage 7 cryptographic/visual inspection and human sign-off reach <code>VERIFIED</code>.
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2 ${
            feedback.type === "success"
              ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
              : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
          }`}
        >
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Corridor Asset Memory Summary */}
      <section className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF1EC] pb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#1D4ED8]" aria-hidden="true" />
              Asset &amp; Location Identity
            </span>
            <h3 className="text-base font-bold text-[#111827] mt-0.5">
              {memory?.title || `Waterlogging — ${site?.site_label || "Aundh-Baner Corridor"}`}
            </h3>
          </div>
          <span
            className={`rounded-md border px-2.5 py-1 font-mono text-[10px] font-bold uppercase ${
              isVerifiedReady
                ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                : "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
            }`}
          >
            {isVerifiedReady ? "VERIFIED MEMORY READY" : "PENDING HUMAN VERIFICATION"}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-4">
            <div className="text-[10px] font-bold uppercase text-[#64748B]">Complaints Tracked</div>
            <div className="text-2xl font-bold text-[#111827] mt-1">
              <AnimatedNumber value={Math.max(memory?.total_complaints ?? 0, baselineComplaints)} />
            </div>
            <div className="text-[11px] text-[#4B5563] mt-0.5">Linked to Aundh-Baner corridor</div>
          </div>

          <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-4">
            <div className="text-[10px] font-bold uppercase text-[#64748B]">Historical Relapses</div>
            <div className="text-2xl font-bold text-[#B45309] mt-1">
              <AnimatedNumber value={Math.max(memory?.total_recurrences ?? 0, history.length)} />
            </div>
            <div className="text-[11px] text-[#4B5563] mt-0.5">45–180d relapse cycle (Synthetic)</div>
          </div>

          <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-4">
            <div className="text-[10px] font-bold uppercase text-[#64748B]">Active Work Orders</div>
            <div className="text-2xl font-bold text-[#1D4ED8] mt-1">
              <AnimatedNumber value={workOrder ? Math.max(1, memory?.total_interventions ?? 1) : (memory?.total_interventions ?? 0)} />
            </div>
            <div className="text-[11px] text-[#4B5563] mt-0.5 truncate">
              {workOrder ? workOrder.title : "None created yet"}
            </div>
          </div>

          <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-4">
            <div className="text-[10px] font-bold uppercase text-[#0F766E]">Approved Lessons</div>
            <div className="text-2xl font-bold text-[#0F766E] mt-1">
              <AnimatedNumber value={approvedLessons.length} />
            </div>
            <div className="text-[11px] text-[#0F766E] mt-0.5">
              {outcomes.length} logged outcome observation(s)
            </div>
          </div>
        </div>

        {/* Worked vs Failed Institutional Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-4 space-y-2">
            <div className="font-bold text-[#047857] flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              Verified / Successful Approaches
            </div>
            {memory?.successful_interventions && memory.successful_interventions.length > 0 ? (
              <ul className="space-y-1.5 text-[#111827]">
                {memory.successful_interventions.map((item, idx) => (
                  <li key={idx} className="rounded-lg bg-white/80 border border-[#A7F3D0] p-2.5">
                    <div className="font-semibold">{String(item.title || item.intervention || "Verified Resolution")}</div>
                    {item.outcome && <div className="text-[11px] text-[#047857]">{String(item.outcome)}</div>}
                  </li>
                ))}
              </ul>
            ) : outcomes.some((o) => o.status === "IMPROVED") ? (
              <div className="rounded-lg bg-white/80 border border-[#A7F3D0] p-2.5 text-[#065F46]">
                Simulated trigger &ldquo;{outcomes[0].trigger_event}&rdquo; recorded status <strong>IMPROVED</strong>. Click <strong>Update Infrastructure Memory</strong> above after approving Stage 7 verification.
              </div>
            ) : (
              <p className="text-[#065F46]">
                No permanently verified fix recorded until Stage 7 verification and Stage 8 observation are saved.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2]/60 p-4 space-y-2">
            <div className="font-bold text-[#B91C1C] flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
              <XCircle className="w-4 h-4" aria-hidden="true" />
              Repeated Temporary / Failed Fixes (Synthetic History)
            </div>
            <ul className="space-y-1.5 text-[#111827]">
              {(memory?.failed_interventions && memory.failed_interventions.length > 0
                ? memory.failed_interventions
                : history.map((h) => ({
                    title: h.intervention_taken,
                    outcome: h.intervention_outcome,
                    recurrence_days: h.recurrence_after_days,
                  }))
              )
                .slice(0, 4)
                .map((item: Record<string, unknown>, idx: number) => (
                  <li key={idx} className="rounded-lg bg-white/80 border border-[#FECACA] p-2.5">
                    <div className="font-semibold">{String(item.title || item.intervention || "Prior cleaning")}</div>
                    <div className="text-[11px] text-[#7F1D1D]">
                      {String(item.outcome || "Temporary relief")}
                      {item.recurrence_days ? ` · Relapsed after ${item.recurrence_days}d` : ""}
                    </div>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Searchable Institutional Knowledge Index */}
      <section className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF1EC] pb-3">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              Search Institutional Knowledge Base
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Retrieve prior cases, verification status, recurrence patterns, and approved engineering lessons for future investigations.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
          className="flex flex-wrap gap-2"
        >
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by corridor, problem, intervention, or lesson (e.g. Aundh-Baner, waterlogging)..."
              className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] pl-9 pr-3 py-2 text-xs text-[#111827] placeholder-[#64748B] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={searching}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            Search
          </button>

          {["Aundh-Baner", "Waterlogging", "Drain"].map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                setQuery(chip);
                runSearch(chip);
              }}
              className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] hover:bg-[#EEF1EC] px-3 py-2 text-xs font-medium text-[#374151] cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </form>

        {results.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#DDE2DA] bg-[#F6F7F4] p-6 text-center text-xs text-[#64748B]">
            No matching Infrastructure Memory entries found. Save this case after verification to populate searchable institutional records.
          </div>
        ) : (
          <div className="space-y-3">
            {results.map((item) => (
              <article
                key={item.memory_id}
                className="rounded-xl border border-[#DDE2DA] bg-[#FBFCFA] p-4 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      className={`w-4 h-4 ${item.verified ? "text-[#047857]" : "text-[#B45309]"}`}
                      aria-hidden="true"
                    />
                    <span className="font-bold text-[#111827] text-sm">{item.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        item.verified
                          ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                          : "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                      }`}
                    >
                      {item.verification_status}
                    </span>
                    <ProvenanceBadge truth={item.source_provenance || (item.verified ? "VERIFIED" : "MODEL_ESTIMATION")} />
                  </div>
                </div>

                {item.summary && <p className="text-[#374151] leading-relaxed">{item.summary}</p>}

                <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono text-[#64748B]">
                  {item.location_label && <span>Location: {item.location_label}</span>}
                  <span>Complaints: {item.total_complaints ?? 0}</span>
                  <span>Recurrences: {item.total_recurrences ?? 0}</span>
                  {item.updated_at && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {new Date(item.updated_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                    </span>
                  )}
                </div>

                {item.learned_patterns && item.learned_patterns.length > 0 && (
                  <div className="pt-1 flex flex-wrap gap-1.5">
                    {item.learned_patterns.map((pat, pIdx) => (
                      <span
                        key={pIdx}
                        className="rounded-md bg-white border border-[#DDE2DA] px-2.5 py-1 text-[11px] text-[#111827]"
                      >
                        Lesson: {pat}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
