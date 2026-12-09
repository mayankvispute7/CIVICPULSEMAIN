"use client";

import { useState, useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  Sliders,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Clock,
  IndianRupee,
  Users,
  ShieldAlert,
  Sparkles,
  Scale,
  Table2,
  LayoutGrid,
  AlertCircle,
  Loader2,
  Send,
} from "lucide-react";
import {
  ConstraintResponse,
  DecisionAnalysisResponse,
  EvidenceResponse,
  HistoricalIncidentResponse,
  InterventionResponse,
} from "@/types/api";
import { casesApi } from "@/services/api/cases";
import { AnimatedNumber, ProvenanceBadge } from "./CasePrimitives";

interface CopilotTurn {
  question: string;
  answer: string;
  evidenceRefs: string[];
}

function formatINR(val: number) {
  return `₹${new Intl.NumberFormat("en-IN").format(Math.round(val))}`;
}

export function InterventionLab({
  caseId,
  interventions = [],
  constraints,
  decision,
  history = [],
  evidence = [],
  onRefresh,
  onNavigateExecute,
}: {
  caseId: string;
  interventions: InterventionResponse[];
  constraints?: ConstraintResponse;
  decision?: DecisionAnalysisResponse;
  history?: HistoricalIncidentResponse[];
  evidence?: EvidenceResponse[];
  onRefresh: () => Promise<void> | void;
  onNavigateExecute?: () => void;
}) {
  const sortedOptions = useMemo(
    () =>
      [...interventions].sort(
        (a, b) => (a.rank ?? 99) - (b.rank ?? 99) || (b.expected_risk_reduction ?? 0) - (a.expected_risk_reduction ?? 0)
      ),
    [interventions]
  );

  const [selectedId, setSelectedId] = useState<string>(
    decision?.selected_intervention_id ||
      sortedOptions.find((i) => i.selected)?.intervention_id ||
      sortedOptions[3]?.intervention_id ||
      sortedOptions[0]?.intervention_id ||
      ""
  );
  const [viewMode, setViewMode] = useState<"CARDS" | "TABLE">("CARDS");

  // Constraint controls
  const [budgetLimit, setBudgetLimit] = useState<number>(constraints?.budget_limit ?? 1000000);
  const [deadlineDays, setDeadlineDays] = useState<number>(15);
  const [availableWorkers, setAvailableWorkers] = useState<number>(constraints?.available_workers ?? 12);
  const [applyingConstraints, setApplyingConstraints] = useState(false);
  const [simResult, setSimResult] = useState<Record<string, unknown> | null>(null);
  const [constraintError, setConstraintError] = useState<string | null>(null);

  // Copilot state
  const [rationale, setRationale] = useState<string>(
    decision?.decision_rationale ||
      "Balances structural capacity relief within municipal budget and pre-monsoon schedule."
  );
  const [copilotInput, setCopilotInput] = useState("");
  const [copilotTurns, setCopilotTurns] = useState<CopilotTurn[]>([]);
  const [submittingDecision, setSubmittingDecision] = useState<"ACCEPT" | "REJECT" | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const selectedOption =
    sortedOptions.find((o) => o.intervention_id === selectedId) || sortedOptions[0];

  const topTwo = useMemo(() => {
    const feasible = sortedOptions.filter(
      (o) => o.estimated_cost <= budgetLimit && o.estimated_duration_days <= deadlineDays
    );
    const pool = feasible.length >= 2 ? feasible : sortedOptions;
    return pool.slice(0, 2);
  }, [sortedOptions, budgetLimit, deadlineDays]);

  const timeMachineData = useMemo(() => {
    const red = selectedOption?.expected_risk_reduction ?? 0.5;
    const baseRisk = 82;
    const residualRisk = Math.max(4, Math.round(baseRisk * (1 - red)));
    return [
      { year: "Baseline", doNothingRisk: baseRisk, afterInterventionRisk: baseRisk },
      { year: "Year 1", doNothingRisk: 84, afterInterventionRisk: residualRisk },
      { year: "Year 2", doNothingRisk: 86, afterInterventionRisk: Math.min(80, residualRisk + 2) },
      { year: "Year 3", doNothingRisk: 88, afterInterventionRisk: Math.min(82, residualRisk + 4) },
      { year: "Year 4", doNothingRisk: 90, afterInterventionRisk: Math.min(84, residualRisk + 6) },
      { year: "Year 5", doNothingRisk: 92, afterInterventionRisk: Math.min(86, residualRisk + 7) },
    ];
  }, [selectedOption]);

  const handleApplyConstraints = async () => {
    setApplyingConstraints(true);
    setConstraintError(null);
    try {
      await casesApi.updateConstraints(caseId, {
        budget_limit: budgetLimit,
        available_workers: availableWorkers,
        available_equipment: [],
        available_materials: [],
        operational_restrictions: [],
        weather_constraints: [],
      });
      await casesApi.updateSimulationConstraints(caseId, {
        budget: budgetLimit,
        deadline_days: deadlineDays,
        workers: availableWorkers,
      });
      if (selectedOption) {
        const res = await casesApi.simulateIntervention(caseId, {
          intervention_id: selectedOption.intervention_id,
          budget: budgetLimit,
          deadline_days: deadlineDays,
          workers: availableWorkers,
        });
        setSimResult(res);
      }
      await casesApi.getDecisionAnalysis(caseId);
      await onRefresh();
    } catch (err) {
      setConstraintError(
        err instanceof Error ? err.message : "Failed to recalculate constraints with backend."
      );
    } finally {
      setApplyingConstraints(false);
    }
  };

  const askCopilot = (question: string) => {
    const q = question.trim();
    if (!q || sortedOptions.length === 0) return;

    const lower = q.toLowerCase();
    const first = topTwo[0] || sortedOptions[0];
    const second = topTwo[1] || sortedOptions[1] || sortedOptions[0];
    const cheapestEffective = [...sortedOptions]
      .filter((o) => o.expected_risk_reduction >= 0.4)
      .sort((a, b) => a.estimated_cost - b.estimated_cost)[0];

    let answer = "";
    const refs = [
      `${history.length} historical synthetic incidents`,
      `${evidence.length} case evidence records`,
      `Budget cap ${formatINR(budgetLimit)}`,
    ];

    if (lower.includes("compare") || lower.includes("top two")) {
      answer = `Comparing #1 "${first.title}" (${formatINR(first.estimated_cost)}, ${first.estimated_duration_days}d, -${Math.round(first.expected_risk_reduction * 100)}% est. risk) against #2 "${second.title}" (${formatINR(second.estimated_cost)}, ${second.estimated_duration_days}d, -${Math.round(second.expected_risk_reduction * 100)}% est. risk): "${first.title}" fits current constraints (${first.estimated_cost <= budgetLimit ? "within" : "exceeds"} ${formatINR(budgetLimit)} cap). Prior cleanings recurred in 45–180 days, so structural/inlet options carry stronger estimated durability—subject to unverified pipe condition.`;
    } else if (lower.includes("cost") || lower.includes("reduce") || lower.includes("budget")) {
      const target = cheapestEffective || sortedOptions[0];
      answer = `Lowest-cost option achieving ≥40% estimated risk reduction is "${target.title}" at ${formatINR(target.estimated_cost)} (${target.estimated_duration_days} days, -${Math.round(target.expected_risk_reduction * 100)}% est. risk). Avoid selecting Emergency Drain Cleaning (${formatINR(sortedOptions.find((o) => o.title.includes("Emergency"))?.estimated_cost ?? 113100)}) as a permanent fix because similar historical cleaning relapsed within 90 days.`;
    } else if (lower.includes("rain") || lower.includes("monsoon") || lower.includes("weather")) {
      answer = `If heavy rainfall hits before structural completion, options taking >${deadlineDays} days risk incomplete curing or trench inundation. Short-duration inlet rehabilitation (${sortedOptions.find((o) => o.title.includes("Inlet Rehab"))?.estimated_duration_days ?? 4}d) or staged phasing reduces monsoon disruption, while Replanning Copilot in Stage 6 can log active weather delays.`;
    } else if (selectedOption) {
      answer = `For selected option "${selectedOption.title}": estimated cost is ${formatINR(selectedOption.estimated_cost)}, duration ${selectedOption.estimated_duration_days} days, ${selectedOption.workers_required} workers, and -${Math.round(selectedOption.expected_risk_reduction * 100)}% screening risk reduction. Fit against ${formatINR(budgetLimit)} budget is ${selectedOption.estimated_cost <= budgetLimit ? "FEASIBLE" : "OVER BUDGET by " + formatINR(selectedOption.estimated_cost - budgetLimit)}.`;
    }

    setCopilotTurns((prev) => [{ question: q, answer, evidenceRefs: refs }, ...prev]);
    setCopilotInput("");
  };

  const handleRejectOption = async () => {
    if (!selectedOption) return;
    setSubmittingDecision("REJECT");
    setActionFeedback(null);
    try {
      await casesApi.recordDecision(caseId, {
        intervention_id: selectedOption.intervention_id,
        decision: "REJECTED",
        rationale: rationale || `Rejected ${selectedOption.title} under current review`,
        rejected_reasons: ["Marked non-preferred in Decision Copilot"],
      });
      await onRefresh();
      setActionFeedback({
        type: "success",
        text: `Recorded REJECTED decision for "${selectedOption.title}" in backend decision log.`,
      });
    } catch (err) {
      setActionFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save rejection decision.",
      });
    } finally {
      setSubmittingDecision(null);
    }
  };

  const handleAcceptAndCreatePlan = async () => {
    if (!selectedOption) return;
    setSubmittingDecision("ACCEPT");
    setActionFeedback(null);
    try {
      await casesApi.recordDecision(caseId, {
        intervention_id: selectedOption.intervention_id,
        decision: "ACCEPTED",
        rationale,
      });
      await casesApi.createResolutionPlan(caseId, selectedOption.intervention_id, {
        rationale,
        approved_by: "municipal_decision_lead",
      });
      await onRefresh();
      setActionFeedback({
        type: "success",
        text: `Accepted "${selectedOption.title}", approved resolution plan, and generated active Work Order.`,
      });
      if (onNavigateExecute) {
        onNavigateExecute();
      }
    } catch (err) {
      setActionFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to persist decision or generate work order.",
      });
    } finally {
      setSubmittingDecision(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
            <span>Stage 5 · Intervention Simulation &amp; Decision Copilot</span>
            <ProvenanceBadge truth="MODEL_ESTIMATION" />
          </div>
          <h2 className="text-xl font-bold text-[#111827] mt-1 tracking-tight">
            Evaluate Eight Candidate Interventions &amp; Authorize Work Order
          </h2>
          <p className="text-sm text-[#4B5563] mt-0.5 max-w-3xl">
            Compare cost, duration, estimated risk reduction, and engineering constraints across all {sortedOptions.length} backend options before persisting an executive decision.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#DDE2DA] bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode("CARDS")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === "CARDS" ? "bg-[#111827] text-white" : "text-[#4B5563] hover:text-[#111827]"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
            Cards
          </button>
          <button
            type="button"
            onClick={() => setViewMode("TABLE")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === "TABLE" ? "bg-[#111827] text-white" : "text-[#4B5563] hover:text-[#111827]"
            }`}
          >
            <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
            Side-by-Side Matrix
          </button>
        </div>
      </div>

      {/* Interactive Constraint Bar */}
      <section className="rounded-2xl border border-[#DDE2DA] bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#111827]">
              Adjust Operational Constraints
            </h3>
            <ProvenanceBadge truth="ASSUMPTION" />
          </div>
          {simResult && (
            <span className="rounded-md border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0F766E]">
              Live Backend Simulation: {String(simResult.feasibility || "UPDATED")}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[#4B5563] uppercase tracking-wider">
              Budget Limit (₹)
            </span>
            <input
              type="number"
              min={100000}
              step={50000}
              value={budgetLimit}
              onChange={(e) => setBudgetLimit(Math.max(50000, Number(e.target.value) || 0))}
              className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-sm font-mono font-semibold text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[#4B5563] uppercase tracking-wider">
              Deadline Ceiling (Days)
            </span>
            <input
              type="number"
              min={1}
              max={60}
              value={deadlineDays}
              onChange={(e) => setDeadlineDays(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-sm font-mono font-semibold text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[#4B5563] uppercase tracking-wider">
              Available Workers
            </span>
            <input
              type="number"
              min={1}
              max={50}
              value={availableWorkers}
              onChange={(e) => setAvailableWorkers(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-sm font-mono font-semibold text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
            />
          </label>

          <button
            type="button"
            onClick={handleApplyConstraints}
            disabled={applyingConstraints}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
          >
            {applyingConstraints ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Scale className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            Apply &amp; Re-Rank Options
          </button>
        </div>

        {constraintError && (
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
            {constraintError}
          </div>
        )}
      </section>

      {/* Intervention Options View (Cards or Matrix) */}
      {viewMode === "TABLE" ? (
        <section className="rounded-2xl border border-[#DDE2DA] bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#EEF1EC] bg-[#F6F7F4] text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3 px-4">Intervention</th>
                  <th className="py-3 px-3">Est. Cost</th>
                  <th className="py-3 px-3">Duration</th>
                  <th className="py-3 px-3">Risk Reduction</th>
                  <th className="py-3 px-3">Crew</th>
                  <th className="py-3 px-3">Constraint Fit</th>
                  <th className="py-3 px-4">Assumptions &amp; Dependencies</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1EC]">
                {sortedOptions.map((opt) => {
                  const isSelected = opt.intervention_id === selectedId;
                  const fitsBudget = opt.estimated_cost <= budgetLimit;
                  const fitsTime = opt.estimated_duration_days <= deadlineDays;
                  const fitsCrew = opt.workers_required <= availableWorkers;
                  const feasible = fitsBudget && fitsTime && fitsCrew;
                  return (
                    <tr
                      key={opt.intervention_id}
                      onClick={() => setSelectedId(opt.intervention_id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? "bg-[#EFF4FF]/70" : "hover:bg-[#F6F7F4]/60"
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#111827]">{opt.title}</div>
                        <div className="text-[11px] text-[#64748B] line-clamp-1">{opt.description}</div>
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold text-[#111827]">
                        {formatINR(opt.estimated_cost)}
                      </td>
                      <td className="py-3 px-3 font-mono text-[#374151]">
                        {opt.estimated_duration_days}d
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-[#0F766E]">
                        -{Math.round(opt.expected_risk_reduction * 100)}%
                      </td>
                      <td className="py-3 px-3 font-mono text-[#374151]">
                        {opt.workers_required}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            feasible
                              ? "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]"
                              : "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                          }`}
                        >
                          {feasible ? "FEASIBLE" : !fitsBudget ? "OVER BUDGET" : !fitsTime ? "OVER DEADLINE" : "CREW CAP"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[11px] text-[#4B5563]">
                        {(opt.assumptions?.[0] as string) || opt.recurrence_outlook || "Requires pre-start drain inspection"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {sortedOptions.map((opt) => {
            const isSelected = opt.intervention_id === selectedId;
            const redPct = Math.round(opt.expected_risk_reduction * 100);
            const fitsBudget = opt.estimated_cost <= budgetLimit;
            const fitsTime = opt.estimated_duration_days <= deadlineDays;
            return (
              <button
                key={opt.intervention_id}
                type="button"
                onClick={() => setSelectedId(opt.intervention_id)}
                className={`text-left rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? "border-[#1D4ED8] bg-[#EFF4FF]/60 ring-2 ring-[#1D4ED8]/20 shadow-sm"
                    : "border-[#DDE2DA] bg-white hover:border-[#9CA3AF] shadow-xs"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                      Option #{opt.rank ?? "—"}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                        fitsBudget && fitsTime
                          ? "bg-[#ECFDF5] text-[#047857]"
                          : "bg-[#FFFBEB] text-[#B45309]"
                      }`}
                    >
                      {fitsBudget && fitsTime ? "Fits Cap" : !fitsBudget ? "Over ₹ Cap" : "Over Days"}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-[#111827] leading-snug">{opt.title}</h4>
                  <p className="text-xs text-[#4B5563] mt-1 line-clamp-2 leading-relaxed">
                    {opt.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#EEF1EC] grid grid-cols-3 gap-1.5 text-[11px]">
                  <div>
                    <div className="text-[#64748B] flex items-center gap-0.5">
                      <IndianRupee className="w-3 h-3" aria-hidden="true" />
                      Cost
                    </div>
                    <div className="font-mono font-bold text-[#111827] mt-0.5">
                      {formatINR(opt.estimated_cost)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#64748B] flex items-center gap-0.5">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      Dur.
                    </div>
                    <div className="font-mono font-bold text-[#111827] mt-0.5">
                      {opt.estimated_duration_days}d
                    </div>
                  </div>
                  <div>
                    <div className="text-[#64748B]">Est. Drop</div>
                    <div className="font-mono font-bold text-[#0F766E] mt-0.5">
                      -{redPct}%
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Split Workspace: Time Machine Chart (left) + Decision Copilot (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Selected Option Deep-Dive + 5-Year Time Machine */}
        <section className="lg:col-span-5 rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-start justify-between gap-2 border-b border-[#EEF1EC] pb-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                Selected Scenario Analysis
              </span>
              <h3 className="text-base font-bold text-[#111827] mt-0.5">
                {selectedOption?.title || "Select an Intervention"}
              </h3>
            </div>
            <ProvenanceBadge truth="MODEL_ESTIMATION" />
          </div>

          {selectedOption && (
            <>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-3">
                  <div className="text-[10px] font-semibold uppercase text-[#64748B]">Est. Cost</div>
                  <div className="text-sm font-bold font-mono text-[#111827] mt-0.5">
                    {formatINR(selectedOption.estimated_cost)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-3">
                  <div className="text-[10px] font-semibold uppercase text-[#64748B]">Duration</div>
                  <div className="text-sm font-bold font-mono text-[#111827] mt-0.5">
                    <AnimatedNumber value={selectedOption.estimated_duration_days} suffix=" days" />
                  </div>
                </div>
                <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-3">
                  <div className="text-[10px] font-semibold uppercase text-[#0F766E]">Est. Drop</div>
                  <div className="text-sm font-bold font-mono text-[#0F766E] mt-0.5">
                    -<AnimatedNumber value={Math.round(selectedOption.expected_risk_reduction * 100)} suffix="%" />
                  </div>
                </div>
              </div>

              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={timeMachineData} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEF1EC" vertical={false} />
                    <XAxis dataKey="year" tick={{ fill: "#4B5563", fontSize: 11 }} axisLine={{ stroke: "#DDE2DA" }} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: "#4B5563", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#DDE2DA",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Area
                      type="monotone"
                      dataKey="doNothingRisk"
                      name="Do-Nothing Risk %"
                      stroke="#DC2626"
                      fill="#FEE2E2"
                      fillOpacity={0.35}
                      strokeWidth={2}
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="afterInterventionRisk"
                      name="Post-Intervention Est. %"
                      stroke="#0F766E"
                      fill="#CCFBF1"
                      fillOpacity={0.45}
                      strokeWidth={2}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2 text-xs text-[#4B5563] border-t border-[#EEF1EC] pt-3">
                <div className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                  <span>
                    Crew Required: <strong className="text-[#111827]">{selectedOption.workers_required} personnel</strong>
                  </span>
                </div>
                {selectedOption.assumptions && selectedOption.assumptions.length > 0 && (
                  <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/60 p-3 text-[11px] text-[#78350F]">
                    <span className="font-bold uppercase tracking-wider block mb-1">
                      Explicit Engineering Assumptions
                    </span>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {selectedOption.assumptions.map((a, idx) => (
                        <li key={idx}>{String(a)}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </>
          )}
        </section>

        {/* Expanded Decision Copilot Workspace */}
        <section className="lg:col-span-7 rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF1EC] pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827]">
                Executive Decision Copilot
              </h3>
            </div>
            <span className="rounded-md border border-[#DDE2DA] bg-[#F6F7F4] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#4B5563]">
              DETERMINISTIC CASE ANALYZER
            </span>
          </div>

          {/* Top 2 Comparison Strip */}
          {topTwo.length >= 2 && (
            <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {topTwo.map((opt, idx) => (
                <div key={opt.intervention_id} className="rounded-lg bg-white border border-[#DDE2DA] p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                    Feasible Candidate #{idx + 1}
                  </div>
                  <div className="font-bold text-[#111827] mt-0.5">{opt.title}</div>
                  <div className="font-mono text-[11px] text-[#374151] mt-1">
                    {formatINR(opt.estimated_cost)} · {opt.estimated_duration_days}d · -{Math.round(opt.expected_risk_reduction * 100)}% risk
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Copilot Quick Prompts */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              Ask Case Trade-Off Questions
            </span>
            <div className="flex flex-wrap gap-2">
              {[
                "Compare top two options",
                "How can I reduce cost?",
                "What if it rains?",
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => askCopilot(prompt)}
                  className="rounded-lg border border-[#BFDBFE] bg-[#EFF4FF] hover:bg-[#DBEAFE] px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                askCopilot(copilotInput);
              }}
              className="flex gap-2 pt-1"
            >
              <input
                type="text"
                value={copilotInput}
                onChange={(e) => setCopilotInput(e.target.value)}
                placeholder="Ask about cost caps, rain exposure, or selected option constraints..."
                className="flex-1 rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3.5 py-2 text-xs text-[#111827] placeholder-[#64748B] focus:border-[#1D4ED8] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                Ask
              </button>
            </form>
          </div>

          {/* Copilot Responses */}
          {copilotTurns.length > 0 && (
            <div className="space-y-2.5 max-h-[210px] overflow-y-auto cp-scrollbar pr-1">
              {copilotTurns.map((turn, idx) => (
                <div key={idx} className="rounded-xl border border-[#DDE2DA] bg-[#FBFCFA] p-3.5 text-xs space-y-1.5">
                  <div className="font-semibold text-[#1D4ED8]">Q: {turn.question}</div>
                  <p className="text-[#1F2937] leading-relaxed">{turn.answer}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {turn.evidenceRefs.map((ref, rIdx) => (
                      <span
                        key={rIdx}
                        className="rounded bg-[#EEF1EC] px-2 py-0.5 font-mono text-[10px] text-[#4B5563]"
                      >
                        Ref: {ref}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Executive Decision Persistence Form */}
          <div className="border-t border-[#EEF1EC] pt-4 space-y-3">
            <label className="block space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#4B5563]">
                Decision Rationale (Persisted to Backend Audit)
              </span>
              <textarea
                rows={2}
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
                className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </label>

            {decision?.selected_intervention_id && (
              <div className="rounded-lg border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-[11px] text-[#374151] flex items-center gap-2">
                <ShieldAlert className="w-3.5 h-3.5 text-[#0F766E] shrink-0" aria-hidden="true" />
                <span>
                  Currently persisted decision:{" "}
                  <strong className="text-[#111827]">
                    {sortedOptions.find((o) => o.intervention_id === decision.selected_intervention_id)?.title ||
                      decision.selected_intervention_id}
                  </strong>
                </span>
              </div>
            )}

            {actionFeedback && (
              <div
                className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center gap-2 ${
                  actionFeedback.type === "success"
                    ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                    : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                }`}
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{actionFeedback.text}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={handleRejectOption}
                disabled={submittingDecision !== null || !selectedOption}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#FECACA] bg-white hover:bg-[#FEF2F2] disabled:opacity-50 px-4 py-2 text-xs font-semibold text-[#B91C1C] transition-colors cursor-pointer"
              >
                {submittingDecision === "REJECT" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Reject Option
              </button>

              <button
                type="button"
                onClick={handleAcceptAndCreatePlan}
                disabled={submittingDecision !== null || !selectedOption}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] disabled:opacity-50 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
              >
                {submittingDecision === "ACCEPT" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Accept &amp; Generate Work Order
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
