"use client";

import { useState, useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Clock,
  Info,
  Sliders,
  TrendingUp,
} from "lucide-react";
import {
  FailureCaseResponse,
  HistoricalIncidentResponse,
} from "@/types/api";
import {
  AnimatedNumber,
  IntelligenceProgressStrip,
  IntelligenceStep,
  ProvenanceBadge,
} from "./CasePrimitives";

const BASELINE_WEIGHTS = [
  { key: "historical", label: "Historical Recurrence", maxWeight: 0.25, observedScore: 0.2, note: "4 synthetic recurrence logs inside 24 months (0.20 / 0.25)" },
  { key: "infrastructure", label: "Infrastructure Vulnerability", maxWeight: 0.25, observedScore: 0.1875, note: "Drainage bottleneck & carriageway depression (0.1875 / 0.25)" },
  { key: "rainfall", label: "Rainfall / Seasonal Exposure", maxWeight: 0.20, observedScore: 0.16, note: "Peak monsoon runoff clustering signal (0.16 / 0.20)" },
  { key: "complaints", label: "Complaint Density", maxWeight: 0.15, observedScore: 0.15, note: "188 linked cluster complaints saturate tier (0.15 / 0.15)" },
  { key: "interventions", label: "Prior Temporary Fixes", maxWeight: 0.15, observedScore: 0.12, note: "Desilting/pumping relapsed within 45–180 days (0.12 / 0.15)" },
];

export function PredictView({
  prediction,
  caseData,
  history = [],
  complaintCount,
  onSimulate,
}: {
  prediction?: {
    current_risk_score?: number;
    risk_category?: string;
    recurrence_probability?: number;
    expected_incidents_5yr?: string;
    expected_complaints_5yr?: string;
    explanation?: string;
    data_truth?: string;
  } & Record<string, unknown>;
  caseData: FailureCaseResponse;
  history?: HistoricalIncidentResponse[];
  complaintCount?: number;
  onSimulate?: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [rainMultiplier, setRainMultiplier] = useState<number>(1.0);
  const [maintenanceCredit, setMaintenanceCredit] = useState<number>(0);

  const rawScore = prediction?.current_risk_score ?? 0.82;
  const rawPct = Math.round(rawScore * 100);
  const riskCategory = prediction?.risk_category || (rawPct >= 75 ? "HIGH" : rawPct >= 45 ? "MEDIUM" : "LOW");
  const expectedIncidents = prediction?.expected_incidents_5yr || "8-12";
  const expectedComplaints = prediction?.expected_complaints_5yr || "150-282";
  const totalComplaints = complaintCount ?? 188;

  // Interactive screening sensitivity (purely client-side exploration around backend baseline)
  const adjustedScore = useMemo(() => {
    const rainDelta = (rainMultiplier - 1.0) * 0.16;
    const adjusted = Math.max(0.15, Math.min(0.98, rawScore + rainDelta - maintenanceCredit / 100));
    return adjusted;
  }, [rawScore, rainMultiplier, maintenanceCredit]);

  const adjustedPct = Math.round(adjustedScore * 100);

  const trajectoryData = useMemo(() => {
    const scale = adjustedScore / Math.max(0.01, rawScore);
    return [
      { year: "Baseline (Y0)", incidents: 2, cumulativeComplaints: Math.round(totalComplaints * 0.22), severityIndex: Math.round(adjustedPct * 0.65) },
      { year: "Year 1", incidents: Math.round(2 * scale * 10) / 10, cumulativeComplaints: Math.round(42 * scale), severityIndex: Math.min(98, Math.round(adjustedPct * 0.82)) },
      { year: "Year 2", incidents: Math.round(4 * scale * 10) / 10, cumulativeComplaints: Math.round(88 * scale), severityIndex: Math.min(98, Math.round(adjustedPct * 0.90)) },
      { year: "Year 3", incidents: Math.round(6.2 * scale * 10) / 10, cumulativeComplaints: Math.round(138 * scale), severityIndex: Math.min(98, Math.round(adjustedPct * 0.96)) },
      { year: "Year 4", incidents: Math.round(8.4 * scale * 10) / 10, cumulativeComplaints: Math.round(186 * scale), severityIndex: Math.min(98, Math.round(adjustedPct * 1.0)) },
      { year: "Year 5", incidents: Math.round(10.2 * scale * 10) / 10, cumulativeComplaints: Math.round(220 * scale), severityIndex: Math.min(98, Math.round(adjustedPct * 1.04)) },
    ];
  }, [adjustedScore, rawScore, totalComplaints, adjustedPct]);

  const progressSteps: IntelligenceStep[] = [
    {
      id: "hist-wt",
      message: "Weighting historical recurrence...",
      result: `${history.length} relapses scored 0.20 / 0.25`,
      sourceLabel: "Screening model",
      targetAnchor: "screening-methodology",
    },
    {
      id: "complaint-wt",
      message: "Scoring complaint burden...",
      result: `${totalComplaints} reports -> 0.15 / 0.15`,
      sourceLabel: "Complaint ledger",
      targetAnchor: "prediction-kpis",
    },
    {
      id: "baseline-5yr",
      message: "Projecting 5-year do-nothing range...",
      result: `${expectedIncidents} events · ${expectedComplaints} complaints`,
      sourceLabel: "Linear baseline",
      targetAnchor: "five-year-baseline",
    },
  ];

  // Gauge arc geometry (semi-circle)
  const arcLength = 251.2;
  const strokeDashoffset = arcLength - (arcLength * Math.min(100, rawPct)) / 100;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
            <span>Stage 4 · Screening Recurrence Forecast</span>
            <ProvenanceBadge truth={prediction?.data_truth || "MODEL_ESTIMATION"} />
            <span className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#B45309]">
              SCREENING ESTIMATE — NOT A FLOOD HYDRAULIC MODEL
            </span>
          </div>
          <h2 className="text-xl font-bold text-[#111827] mt-1 tracking-tight">
            Recurrence Risk &amp; Five-Year Do-Nothing Exposure
          </h2>
          <p className="text-sm text-[#4B5563] mt-0.5 max-w-3xl">
            Auditable weighted screening estimate computed by the backend intervention engine from historical relapse cadence, drainage vulnerability, rainfall seasonality, and complaint volume.
          </p>
        </div>

        {onSimulate && (
          <button
            type="button"
            onClick={onSimulate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
          >
            Compare Interventions in Simulator
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <IntelligenceProgressStrip
        steps={progressSteps}
        mode="DEMO"
        title="Screening Calculation Trace"
      />

      {/* Top Row: Semi-Circular Gauge + Core Exposure KPIs */}
      <div id="prediction-kpis" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Risk Gauge Card */}
        <section className="lg:col-span-5 rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Current Recurrence Risk
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Classification:{" "}
                <span className="font-bold text-[#B91C1C]">{riskCategory} RISK</span>
              </p>
            </div>
            <ProvenanceBadge truth="MODEL_ESTIMATION" />
          </div>

          <div className="my-4 flex flex-col items-center">
            <svg
              viewBox="0 0 200 115"
              className="w-60 h-32 overflow-visible"
              role="img"
              aria-label={`Recurrence probability ${rawPct}%`}
            >
              <defs>
                <linearGradient id="riskArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#0F766E" />
                  <stop offset="55%" stopColor="#D97706" />
                  <stop offset="100%" stopColor="#B91C1C" />
                </linearGradient>
              </defs>
              <path
                d="M 20 100 A 80 80 0 0 1 180 100"
                fill="none"
                stroke="#EEF1EC"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <motion.path
                d="M 20 100 A 80 80 0 0 1 180 100"
                fill="none"
                stroke="url(#riskArcGrad)"
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray={arcLength}
                initial={prefersReducedMotion ? { strokeDashoffset } : { strokeDashoffset: arcLength }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 0.9, ease: "easeOut" }}
              />
              <text
                x="100"
                y="84"
                textAnchor="middle"
                className="fill-[#111827] text-3xl font-bold tabular-nums"
                style={{ fontFamily: "inherit" }}
              >
                {rawPct}%
              </text>
              <text
                x="100"
                y="104"
                textAnchor="middle"
                className="fill-[#64748B] text-[10px] font-semibold uppercase tracking-widest"
              >
                Screening Probability
              </text>
            </svg>
          </div>

          <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-3.5 text-xs text-[#374151] leading-relaxed">
            <span className="font-semibold text-[#111827]">Why Recurrence Is Expected: </span>
            {prediction?.explanation ||
              "Four prior reactive cleanings, desilting, and emergency pumping yielded only 45–180 days of temporary relief while leaving drainage bottleneck capacity unchanged."}
          </div>
        </section>

        {/* Exposure & Baseline Summary Grid */}
        <section className="lg:col-span-7 rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between border-b border-[#EEF1EC] pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827]">
              5-Year Do-Nothing Exposure Baseline
            </h3>
            <ProvenanceBadge truth="MODEL_ESTIMATION" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2]/60 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#991B1B]">
                Expected Recurrences (5yr)
              </div>
              <div className="text-2xl font-bold text-[#111827] mt-1 font-mono tabular-nums">
                {expectedIncidents}
              </div>
              <p className="text-[11px] text-[#64748B] mt-1">
                Projected flood events if unaddressed
              </p>
            </div>

            <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/70 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#92400E]">
                Expected Complaint Burden
              </div>
              <div className="text-2xl font-bold text-[#111827] mt-1 font-mono tabular-nums">
                {expectedComplaints}
              </div>
              <p className="text-[11px] text-[#64748B] mt-1">
                Projected 5-year citizen disruption reports
              </p>
            </div>

            <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                Current Observed Exposure
              </div>
              <div className="text-2xl font-bold text-[#111827] mt-1 tabular-nums">
                <AnimatedNumber value={totalComplaints} />
              </div>
              <p className="text-[11px] text-[#64748B] mt-1">
                Linked complaints · {history.length} prior log entries
              </p>
            </div>
          </div>

          {/* Trace Audit Callout */}
          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF4FF]/70 p-4 text-xs text-[#1E3A8A] leading-relaxed">
            <div className="font-bold flex items-center gap-1.5 mb-1">
              <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
              Backend Audit Note: Tracing 82%, 8–12 &amp; 150–282
            </div>
            The backend <code className="font-mono bg-white/80 px-1 rounded">InterventionEngine.create_predictions</code> sums five screening terms: Historical (<span className="font-mono font-semibold">0.20</span>) + Rainfall (<span className="font-mono font-semibold">0.16</span>) + Infrastructure (<span className="font-mono font-semibold">0.1875</span>) + Complaints (<span className="font-mono font-semibold">0.15</span>) + Prior Temporary Interventions (<span className="font-mono font-semibold">0.12</span>) = <span className="font-mono font-semibold">0.8175</span> (displayed rounded as <span className="font-mono font-semibold">82%</span>). Complaint burden <span className="font-mono font-semibold">150–282</span> scales 5-year frequency (<span className="font-mono font-semibold">8–12</span>) by cluster reporting density.
          </div>
        </section>
      </div>

      {/* 5-Year Chart + Sensitivity Explorer */}
      <div id="five-year-baseline" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recharts Trajectory */}
        <section className="lg:col-span-7 rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF1EC] pb-3">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#B91C1C]" aria-hidden="true" />
                Cumulative Disruption Under Do-Nothing Baseline
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Cumulative complaint trajectory under current screening risk ({adjustedPct}% sensitivity view)
              </p>
            </div>
            <ProvenanceBadge truth="MODEL_ESTIMATION" />
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trajectoryData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="complaintFillLight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF1EC" vertical={false} />
                <XAxis dataKey="year" tick={{ fill: "#4B5563", fontSize: 11 }} axisLine={{ stroke: "#DDE2DA" }} tickLine={false} />
                <YAxis tick={{ fill: "#4B5563", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#DDE2DA",
                    borderRadius: "10px",
                    fontSize: "12px",
                    color: "#111827",
                    boxShadow: "0 4px 12px rgba(17,24,39,0.08)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="cumulativeComplaints"
                  name="Cumulative Complaints (Est.)"
                  stroke="#1D4ED8"
                  strokeWidth={2.5}
                  fill="url(#complaintFillLight)"
                  isAnimationActive={!prefersReducedMotion}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Historical Timeline Context Strip */}
          {history.length > 0 && (
            <div className="pt-2 border-t border-[#EEF1EC]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#4B5563] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#B45309]" aria-hidden="true" />
                  Observed Synthetic Relapse Series ({history.length} incidents)
                </span>
                <ProvenanceBadge truth="SYNTHETIC_DATA" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {history.slice(0, 4).map((h) => (
                  <div key={h.incident_id} className="rounded-lg border border-[#DDE2DA] bg-[#F6F7F4] p-2.5 text-[11px]">
                    <div className="font-mono font-bold text-[#111827]">
                      {new Date(h.occurred_at).toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" })}
                    </div>
                    <div className="text-[#4B5563] truncate mt-0.5">{h.intervention_taken}</div>
                    <div className="font-mono text-[#B45309] font-semibold mt-0.5">
                      Relapsed: {h.recurrence_after_days ?? "—"}d
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Screening Weights Breakdown + Assumption Explorer */}
        <section id="screening-methodology" className="lg:col-span-5 rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-[#EEF1EC] pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827]">
              Weighted Screening Factors
            </h3>
            <ProvenanceBadge truth="ASSUMPTION" />
          </div>

          <div className="space-y-3">
            {BASELINE_WEIGHTS.map((factor) => {
              const pctOfMax = Math.round((factor.observedScore / factor.maxWeight) * 100);
              return (
                <div key={factor.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#111827]">{factor.label}</span>
                    <span className="font-mono text-[#4B5563]">
                      Weight {Math.round(factor.maxWeight * 100)}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EEF1EC] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1D4ED8]"
                      style={{ width: `${pctOfMax}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#64748B]">{factor.note}</p>
                </div>
              );
            })}
          </div>

          {/* Interactive Assumption Sensitivity */}
          <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#111827] flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                Explore Assumption Sensitivity
              </span>
              <span className="font-mono text-xs font-bold text-[#1D4ED8]">
                Adjusted: {adjustedPct}%
              </span>
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-[11px] text-[#4B5563]">
                <span>Monsoon Intensity Factor</span>
                <span className="font-mono font-semibold">{rainMultiplier.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.4}
                step={0.05}
                value={rainMultiplier}
                onChange={(e) => setRainMultiplier(parseFloat(e.target.value))}
                className="w-full accent-[#1D4ED8] cursor-pointer"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[11px] text-[#4B5563]">
                <span>Interim Pre-Monsoon Cleaning Credit</span>
                <span className="font-mono font-semibold">-{maintenanceCredit}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                step={2}
                value={maintenanceCredit}
                onChange={(e) => setMaintenanceCredit(parseInt(e.target.value, 10))}
                className="w-full accent-[#0F766E] cursor-pointer"
              />
            </label>
          </div>
        </section>
      </div>

      {/* Explicit Model Limitations */}
      <section className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB]/60 p-5 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#92400E]">
          <AlertTriangle className="w-4 h-4" aria-hidden="true" />
          Model Limitations &amp; Evidence-to-Baseline Assumptions ({caseData.failure_type})
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-[#78350F] pt-1">
          <div className="rounded-lg bg-white/80 border border-[#FDE68A] p-3">
            <span className="font-semibold block text-[#111827] mb-0.5">Unknown Future Rainfall</span>
            Screening uses seasonal historical exposure, not an IMD precipitation or climate downscaling forecast.
          </div>
          <div className="rounded-lg bg-white/80 border border-[#FDE68A] p-3">
            <span className="font-semibold block text-[#111827] mb-0.5">Unobserved Pipe Defects</span>
            Subsurface culvert collapse or utility encroachment cannot be ruled out without physical CCTV survey.
          </div>
          <div className="rounded-lg bg-white/80 border border-[#FDE68A] p-3">
            <span className="font-semibold block text-[#111827] mb-0.5">Reporting Behaviour Drift</span>
            Complaint volume reflects citizen portal usage and campaign visibility, not purely flood depth.
          </div>
          <div className="rounded-lg bg-white/80 border border-[#FDE68A] p-3">
            <span className="font-semibold block text-[#111827] mb-0.5">Synthetic History Sample</span>
            Prior relapse intervals are derived from 4 synthetic demonstration records rather than municipal GIS work-order logs.
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-[#92400E] pt-1">
          <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Use this output to prioritize engineering inspection and compare intervention trade-offs in Stage 5 (Simulate).
        </div>
      </section>
    </div>
  );
}
