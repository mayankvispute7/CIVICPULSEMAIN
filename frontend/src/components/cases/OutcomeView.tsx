"use client";

import { useState } from "react";
import {
  CloudLightning,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Database,
  Loader2,
  TrendingDown,
  Clock,
  Info,
} from "lucide-react";
import {
  HistoricalIncidentResponse,
  OutcomeResponse,
  PredictionRealityResponse,
  VerificationResponse,
  WorkOrderResponse,
} from "@/types/api";
import { outcomesApi } from "@/services/api/outcomes";
import { AnimatedNumber, ProvenanceBadge } from "./CasePrimitives";

const SIMULATED_TRIGGERS = [
  {
    id: "Monsoon 2026 - Phase 1",
    label: "Monsoon 2026 — Phase 1",
    rainfallMmHr: 48,
    summary: "Simulated sustained 48 mm/hr monsoon spell across Baner-Aundh catchment.",
  },
  {
    id: "Cyclone Warning (Red Alert)",
    label: "Cyclone Warning — Red Alert",
    rainfallMmHr: 85,
    summary: "Simulated extreme 85 mm/hr cyclone outer-band squall stress test.",
  },
  {
    id: "Unseasonal Heavy Downpour",
    label: "Unseasonal Heavy Downpour",
    rainfallMmHr: 62,
    summary: "Simulated sudden 62 mm/hr pre-monsoon cloudburst with high debris load.",
  },
];

export function OutcomeView({
  caseId,
  workOrder,
  verification,
  outcome,
  outcomes = [],
  comparisons = [],
  history = [],
  baselineComplaints = 188,
  onRefresh,
  onNavigateMemory,
}: {
  caseId: string;
  workOrder?: WorkOrderResponse;
  verification?: VerificationResponse;
  outcome?: OutcomeResponse;
  outcomes?: OutcomeResponse[];
  comparisons?: PredictionRealityResponse[];
  history?: HistoricalIncidentResponse[];
  baselineComplaints?: number;
  onRefresh: () => Promise<void> | void;
  onNavigateMemory?: () => void;
}) {
  const [trigger, setTrigger] = useState<string>(SIMULATED_TRIGGERS[0].id);
  const [status, setStatus] = useState<"IMPROVED" | "UNCHANGED" | "RECURRENCE" | "INCONCLUSIVE">(
    "IMPROVED"
  );
  const [complaintsObserved, setComplaintsObserved] = useState<number>(4);
  const [notes, setNotes] = useState<string>(
    "Post-intervention drainage discharge maintained kerb clearance during simulated rainfall stress."
  );

  const [submitting, setSubmitting] = useState(false);
  const [savingMemory, setSavingMemory] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const selectedTriggerMeta =
    SIMULATED_TRIGGERS.find((t) => t.id === trigger) || SIMULATED_TRIGGERS[0];

  const allOutcomes = outcomes.length > 0 ? outcomes : outcome ? [outcome] : [];
  const latestOutcome = allOutcomes[0];
  const latestComp = comparisons[0];

  const handleLogObservation = async () => {
    setSubmitting(true);
    setFeedback(null);
    try {
      await outcomesApi.logOutcome({
        case_id: caseId,
        work_order_id: workOrder?.work_order_id,
        observed_at: new Date().toISOString(),
        status,
        trigger_event: trigger,
        trigger_event_details: {
          simulated: true,
          source: "CIVIC_PULSE_TRIGGER_SIMULATOR",
          rainfall_mm_per_hr: selectedTriggerMeta.rainfallMmHr,
        },
        observed_conditions: {
          before_complaints: baselineComplaints,
          after_complaints: complaintsObserved,
        },
        complaints_during_event: complaintsObserved,
        notes,
      });
      await onRefresh();
      setFeedback({
        type: "success",
        text: `Logged simulated "${trigger}" observation (${status}) and updated prediction-vs-reality comparison.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Observation failed to log. Check backend response.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveToMemory = async () => {
    setSavingMemory(true);
    setFeedback(null);
    try {
      const mem = await outcomesApi.saveCaseToMemory(caseId, {
        reviewer: "municipal_lead_engineer",
        notes: notes || "Saved after verification and impact outcome review.",
      });
      await onRefresh();
      setFeedback({
        type: "success",
        text: mem.verified
          ? `Saved as VERIFIED record (${mem.memory.memory_id.slice(0, 8)}…) in Infrastructure Memory.`
          : `Saved as UNVERIFIED provisional entry (${mem.verification_status}). Approve Stage 7 verification to mark VERIFIED.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save case to Infrastructure Memory.",
      });
    } finally {
      setSavingMemory(false);
    }
  };

  const beforeAfterPctDrop =
    latestOutcome && baselineComplaints > 0
      ? Math.max(
          0,
          Math.round(
            ((baselineComplaints - (latestOutcome.complaints_during_event ?? 0)) /
              baselineComplaints) *
              100
          )
        )
      : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
            <span>Stage 8 · Impact Analysis &amp; Outcome Monitoring</span>
            <ProvenanceBadge truth={latestOutcome?.data_truth || "MODEL_ESTIMATION"} />
          </div>
          <h2 className="text-xl font-bold text-[#111827] mt-1 tracking-tight">
            Simulated Trigger Stress Testing &amp; Predicted-vs-Observed Tracking
          </h2>
          <p className="text-sm text-[#4B5563] mt-0.5 max-w-3xl">
            Evaluate post-intervention performance against a selected weather stress trigger, inspect prediction-versus-reality variance, and promote verified resolutions into Institutional Memory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveToMemory}
            disabled={savingMemory || allOutcomes.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
          >
            {savingMemory ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Database className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            Save to Infrastructure Memory
          </button>

          {onNavigateMemory && (
            <button
              type="button"
              onClick={onNavigateMemory}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE2DA] bg-white hover:bg-[#F6F7F4] px-4 py-2 text-xs font-semibold text-[#111827] cursor-pointer"
            >
              Open Memory
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Explicit Simulated Weather Notice */}
      <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E] flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong className="text-[#78350F]">Simulated Trigger Environment: </strong>
          Selecting Monsoon 2026, Cyclone Red Alert, or Heavy Downpour executes a controlled scenario trigger and logs a time-stamped outcome observation—not live meteorological telemetry.
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2 ${
            feedback.type === "success"
              ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
              : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
          }`}
        >
          <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Split Workspace: Log Observation Form (left) + Before/After & Prediction Comparison (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Simulation Trigger & Observation Form */}
        <section className="lg:col-span-6 rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#EEF1EC] pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2">
              <CloudLightning className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
              Trigger Simulation &amp; Log Observation
            </h3>
            <span className="rounded bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 font-mono text-[10px] font-bold text-[#B45309]">
              SIMULATED TRIGGER
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="font-semibold text-[#374151] block mb-1.5">Select Simulation Trigger</span>
              <div className="grid grid-cols-1 gap-2">
                {SIMULATED_TRIGGERS.map((item) => {
                  const active = trigger === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTrigger(item.id)}
                      className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                        active
                          ? "border-[#1D4ED8] bg-[#EFF4FF]"
                          : "border-[#DDE2DA] bg-[#F6F7F4]/60 hover:bg-[#F6F7F4]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#111827]">{item.label}</span>
                        <span className="font-mono text-[11px] font-semibold text-[#1D4ED8]">
                          {item.rainfallMmHr} mm/hr
                        </span>
                      </div>
                      <p className="text-[11px] text-[#4B5563] mt-0.5">{item.summary}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="font-semibold text-[#374151]">Observed Outcome Status</span>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(
                      e.target.value as "IMPROVED" | "UNCHANGED" | "RECURRENCE" | "INCONCLUSIVE"
                    )
                  }
                  className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="IMPROVED">IMPROVED — Effective relief</option>
                  <option value="UNCHANGED">UNCHANGED — Minor residual pooling</option>
                  <option value="RECURRENCE">RECURRENCE — Flooding returned</option>
                  <option value="INCONCLUSIVE">INCONCLUSIVE — Needs additional rain cycle</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-[#374151]">Complaints During Trigger</span>
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={complaintsObserved}
                  onChange={(e) => setComplaintsObserved(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 font-mono text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="font-semibold text-[#374151]">Field Observation Summary</span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </label>

            <button
              type="button"
              disabled={submitting}
              onClick={handleLogObservation}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#111827] hover:bg-[#1F2937] disabled:opacity-50 px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              Fast-Forward &amp; Log Observation
            </button>
          </div>
        </section>

        {/* Before/After & Predicted Baseline vs Observed */}
        <section className="lg:col-span-6 rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-[#EEF1EC] pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
              Before / After &amp; Predicted Baseline Comparison
            </h3>
            <ProvenanceBadge truth={latestOutcome ? "EVIDENCE" : "MODEL_ESTIMATION"} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-4">
              <div className="text-[10px] font-bold uppercase text-[#64748B]">Before Intervention</div>
              <div className="text-2xl font-bold text-[#111827] mt-1 tabular-nums">
                <AnimatedNumber value={baselineComplaints} />
              </div>
              <div className="text-[11px] text-[#4B5563] mt-0.5">
                Baseline complaints · {history.length} prior relapses
              </div>
            </div>

            <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-4">
              <div className="text-[10px] font-bold uppercase text-[#0F766E]">
                Post-Trigger Observed
              </div>
              <div className="text-2xl font-bold text-[#111827] mt-1 tabular-nums">
                {latestOutcome ? (
                  <AnimatedNumber value={latestOutcome.complaints_during_event ?? 0} />
                ) : (
                  "—"
                )}
              </div>
              <div className="text-[11px] text-[#0F766E] font-medium mt-0.5">
                {latestOutcome ? `Status: ${latestOutcome.status}` : "Log trigger observation first"}
              </div>
            </div>

            <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF4FF] p-4">
              <div className="text-[10px] font-bold uppercase text-[#1D4ED8]">
                Burden Reduction
              </div>
              <div className="text-2xl font-bold text-[#1D4ED8] mt-1 tabular-nums">
                {beforeAfterPctDrop !== null ? (
                  <AnimatedNumber value={beforeAfterPctDrop} suffix="%" />
                ) : (
                  "—"
                )}
              </div>
              <div className="text-[11px] text-[#1E40AF] mt-0.5">
                Verification: {verification?.status || "NOT VERIFIED"}
              </div>
            </div>
          </div>

          {/* Prediction Reality Calibration Row */}
          {latestComp && (
            <div className="rounded-xl border border-[#DDE2DA] bg-[#FBFCFA] p-4 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold uppercase tracking-wider text-[#374151] text-[10px]">
                  Prediction-vs-Reality Audit ({latestComp.predicted_metric})
                </span>
                <span className="rounded bg-[#EFF4FF] border border-[#BFDBFE] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1D4ED8]">
                  {latestComp.comparison_result}
                </span>
              </div>
              <div className="flex flex-wrap gap-4 font-mono text-[11px] text-[#4B5563]">
                <span>Predicted Metric: <strong className="text-[#111827]">{latestComp.predicted_value}</strong></span>
                <span>Observed Value: <strong className="text-[#111827]">{latestComp.observed_value ?? "—"}</strong></span>
                {latestComp.error !== undefined && (
                  <span>Variance: <strong className="text-[#0F766E]">{latestComp.error}</strong></span>
                )}
              </div>
            </div>
          )}

          {/* Observation History Log */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#374151] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                Recorded Observation History ({allOutcomes.length})
              </span>
            </div>

            {allOutcomes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#DDE2DA] bg-[#F6F7F4] p-5 text-center text-xs text-[#64748B]">
                No observations logged yet. Choose a trigger on the left and click <strong>Fast-Forward &amp; Log Observation</strong>.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[260px] overflow-y-auto cp-scrollbar pr-1">
                {allOutcomes.map((obs) => (
                  <div
                    key={obs.outcome_id}
                    className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4]/60 p-3.5 text-xs space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#111827]">
                        {obs.trigger_event || "Recorded Observation"}
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            obs.status === "IMPROVED"
                              ? "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]"
                              : "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                          }`}
                        >
                          {obs.status}
                        </span>
                        <ProvenanceBadge truth={obs.data_truth} />
                      </div>
                    </div>
                    <p className="text-[#4B5563]">{obs.notes}</p>
                    <div className="font-mono text-[10px] text-[#64748B] flex flex-wrap gap-3 pt-0.5">
                      <span>Complaints during event: {obs.complaints_during_event}</span>
                      <span>
                        Logged:{" "}
                        {new Date(obs.observed_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
