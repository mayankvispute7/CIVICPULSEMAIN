"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Compass,
  Microscope,
  History as HistoryIcon,
  TrendingUp,
  Sliders,
  Wrench,
  ShieldCheck,
  Activity,
  Database,
  BookCheck,
  ArrowLeft,
  RotateCcw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  MapPin,
} from "lucide-react";
import { casesApi } from "@/services/api/cases";
import { ProvenanceBadge, resolveCanonicalCaseTitle } from "./CasePrimitives";
import { UnderstandView } from "./UnderstandView";
import { InvestigateView } from "./InvestigateView";
import { HistoryView } from "./HistoryView";
import { PredictView } from "./PredictView";
import { InterventionLab } from "./InterventionLab";
import { ExecuteView } from "./ExecuteView";
import { VerifyView } from "./VerifyView";
import { OutcomeView } from "./OutcomeView";
import { MemoryView } from "./MemoryView";
import { LearnView } from "./LearnView";

type TabId =
  | "UNDERSTAND"
  | "INVESTIGATE"
  | "HISTORY"
  | "PREDICT"
  | "SIMULATE"
  | "EXECUTE"
  | "VERIFY"
  | "OUTCOME"
  | "MEMORY"
  | "LEARN";

const STAGES: { id: TabId; label: string; shortLabel: string; icon: typeof Compass }[] = [
  { id: "UNDERSTAND", label: "Understand", shortLabel: "Understand", icon: Compass },
  { id: "INVESTIGATE", label: "Investigate", shortLabel: "Investigate", icon: Microscope },
  { id: "HISTORY", label: "History", shortLabel: "History", icon: HistoryIcon },
  { id: "PREDICT", label: "Predict", shortLabel: "Predict", icon: TrendingUp },
  { id: "SIMULATE", label: "Simulate & Copilot", shortLabel: "Simulate", icon: Sliders },
  { id: "EXECUTE", label: "Execute", shortLabel: "Execute", icon: Wrench },
  { id: "VERIFY", label: "Verify", shortLabel: "Verify", icon: ShieldCheck },
  { id: "OUTCOME", label: "Outcome", shortLabel: "Outcome", icon: Activity },
  { id: "MEMORY", label: "Memory", shortLabel: "Memory", icon: Database },
  { id: "LEARN", label: "What Did We Learn?", shortLabel: "Learn", icon: BookCheck },
];

export function CaseWorkspace({ caseId }: { caseId: string }) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabId>("UNDERSTAND");
  const [resetting, setResetting] = useState(false);

  const {
    data: caseComplete,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["case-complete", caseId],
    queryFn: () => casesApi.getCaseComplete(caseId),
    staleTime: 10_000,
  });

  const handleRefresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["case-complete", caseId] });
    await refetch();
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await casesApi.resetDemo(caseId);
      await handleRefresh();
      setActiveTab("UNDERSTAND");
    } finally {
      setResetting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F6F7F4] flex flex-col items-center justify-center p-8 text-[#4B5563]">
        <Loader2 className="w-7 h-7 animate-spin text-[#1D4ED8] mb-3" aria-hidden="true" />
        <p className="text-sm font-semibold text-[#111827]">Loading Case Intelligence Workspace…</p>
        <p className="text-xs text-[#64748B] mt-1">
          Resolving cluster evidence, historical logs, screening prediction, and execution state
        </p>
      </div>
    );
  }

  if (error || !caseComplete?.case) {
    return (
      <div className="min-h-screen bg-[#F6F7F4] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#FECACA] bg-white p-6 shadow-xs space-y-4 text-center">
          <AlertCircle className="w-8 h-8 text-[#B91C1C] mx-auto" aria-hidden="true" />
          <h1 className="text-base font-bold text-[#111827]">Unable to Load Failure Case</h1>
          <p className="text-xs text-[#4B5563]">
            {error instanceof Error
              ? error.message
              : "The requested case or cluster record could not be retrieved from the backend."}
          </p>
          <div className="flex justify-center gap-3">
            <Link
              href="/cases"
              className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-4 py-2 text-xs font-semibold text-[#111827]"
            >
              View All Cases
            </Link>
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const caseData = caseComplete.case;
  const canonicalTitle = resolveCanonicalCaseTitle(caseData.title, caseData.failure_type);
  const completedMap: Record<TabId, boolean> = {
    UNDERSTAND: true,
    INVESTIGATE: (caseComplete.evidence?.length || 0) > 0,
    HISTORY: (caseComplete.history?.historical_incidents?.length || 0) > 0,
    PREDICT: Boolean(caseComplete.prediction || (caseComplete.predictions?.length || 0) > 0),
    SIMULATE: Boolean(caseComplete.decision?.selected_intervention_id),
    EXECUTE:
      Boolean(caseComplete.work_order) &&
      (caseComplete.tasks || []).some((t) => t.status === "COMPLETED"),
    VERIFY: caseComplete.verification?.status === "VERIFIED",
    OUTCOME: (caseComplete.outcomes?.length || 0) > 0 || Boolean(caseComplete.outcome),
    MEMORY: Boolean(caseComplete.memory),
    LEARN: (caseComplete.learnings || []).some((l) => l.learning_type === "verified_lesson"),
  };
  const completedStagesCount = Object.values(completedMap).filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[#F6F7F4] text-[#111827]">
      {/* Case Workspace Subheader (scrolls naturally under sticky global Navbar) */}
      <header className="relative border-b border-[#DDE2DA] bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/situation"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDE2DA] bg-[#F6F7F4] hover:bg-[#EEF1EC] px-2.5 py-1.5 text-xs font-semibold text-[#374151] transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Situation Map
            </Link>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-bold text-[#111827] truncate">
                  {canonicalTitle}
                </h1>
                <span className="rounded-md border border-[#BFDBFE] bg-[#EFF4FF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1D4ED8] uppercase">
                  {caseData.failure_type}
                </span>
                <ProvenanceBadge truth={caseData.data_truth} />
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[#64748B] font-mono mt-0.5">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#0F766E]" aria-hidden="true" />
                  {caseComplete.site?.site_label || "Aundh-Baner"}
                </span>
                <span>Case #{caseData.case_id.slice(0, 8)}</span>
                <span>
                  {completedStagesCount}/{STAGES.length} stages active
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetDemo}
              disabled={resetting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDE2DA] bg-white hover:bg-[#F6F7F4] px-3 py-1.5 text-xs font-semibold text-[#374151] transition-colors cursor-pointer"
              title="Reset execution, verification, outcome, and learning state for clean re-walkthrough"
            >
              {resetting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              Reset Workflow
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Stage Strip */}
        <div className="lg:hidden border-t border-[#EEF1EC] px-4 py-2 overflow-x-auto cp-scrollbar flex gap-1.5">
          {STAGES.map((stage, idx) => {
            const active = activeTab === stage.id;
            const Icon = stage.icon;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setActiveTab(stage.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? "bg-[#111827] text-white"
                    : "border border-[#DDE2DA] bg-[#F6F7F4] text-[#374151]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{idx + 1}.</span>
                <span>{stage.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Container */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex gap-6 items-start">
        {/* Desktop Persistent Stage Rail */}
        <aside className="hidden lg:block w-64 shrink-0 sticky top-20">
          <nav
            aria-label="Case intelligence workflow stages"
            className="rounded-2xl border border-[#DDE2DA] bg-white p-2.5 shadow-xs space-y-1"
          >
            <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#64748B] border-b border-[#EEF1EC] mb-1">
              Intelligence Pipeline
            </div>
            {STAGES.map((stage, idx) => {
              const active = activeTab === stage.id;
              const isDone = completedMap[stage.id];
              const Icon = stage.icon;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveTab(stage.id)}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer text-left ${
                    active
                      ? "bg-[#111827] text-white shadow-xs"
                      : "text-[#374151] hover:bg-[#F6F7F4] hover:text-[#111827]"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? "text-[#93C5FD]" : "text-[#64748B]"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      <span className="font-mono text-[10px] opacity-70 mr-1.5">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      {stage.label}
                    </span>
                  </span>

                  {isDone && (
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? "text-[#34D399]" : "text-[#0F766E]"
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Stage Body */}
        <main className="flex-1 min-w-0">
          {activeTab === "UNDERSTAND" && (
            <UnderstandView
              completeData={caseComplete}
              completedStagesCount={completedStagesCount}
              totalStages={STAGES.length}
              onStartInvestigation={() => setActiveTab("INVESTIGATE")}
              onJumpToStage={(id) => setActiveTab(id as TabId)}
            />
          )}

          {activeTab === "INVESTIGATE" && (
            <InvestigateView
              caseComplete={caseComplete}
              onNavigateTab={(id) => setActiveTab(id as TabId)}
            />
          )}

          {activeTab === "HISTORY" && (
            <HistoryView
              history={caseComplete.history}
              recurrenceCount={caseData.recurrence_count}
              approachResearch={caseComplete.approach_research}
              onJumpToSimulate={() => setActiveTab("SIMULATE")}
            />
          )}

          {activeTab === "PREDICT" && (
            <PredictView
              prediction={caseComplete.prediction}
              caseData={caseData}
              history={caseComplete.history?.historical_incidents || []}
              complaintCount={
                caseComplete.complaints?.length || caseComplete.cluster?.complaint_count
              }
              onSimulate={() => setActiveTab("SIMULATE")}
            />
          )}

          {activeTab === "SIMULATE" && (
            <InterventionLab
              caseId={caseData.case_id}
              interventions={caseComplete.interventions || []}
              constraints={caseComplete.constraints}
              decision={caseComplete.decision}
              history={caseComplete.history?.historical_incidents || []}
              evidence={caseComplete.evidence || []}
              onRefresh={handleRefresh}
              onNavigateExecute={() => setActiveTab("EXECUTE")}
            />
          )}

          {activeTab === "EXECUTE" && (
            <ExecuteView
              workOrder={caseComplete.work_order}
              roadmap={caseComplete.roadmap}
              tasks={caseComplete.tasks || []}
              replanEvents={caseComplete.replan_events || []}
              executionEvents={caseComplete.execution_events || []}
              onRefresh={handleRefresh}
              onNavigateSimulate={() => setActiveTab("SIMULATE")}
              onNavigateVerify={() => setActiveTab("VERIFY")}
            />
          )}

          {activeTab === "VERIFY" && (
            <VerifyView
              workOrder={caseComplete.work_order}
              tasks={caseComplete.tasks || []}
              evidenceList={caseComplete.field_evidence || []}
              verification={caseComplete.verification}
              onRefresh={handleRefresh}
              onNavigateExecute={() => setActiveTab("EXECUTE")}
              onNavigateOutcome={() => setActiveTab("OUTCOME")}
            />
          )}

          {activeTab === "OUTCOME" && (
            <OutcomeView
              caseId={caseData.case_id}
              workOrder={caseComplete.work_order}
              verification={caseComplete.verification}
              outcome={caseComplete.outcome}
              outcomes={caseComplete.outcomes || []}
              comparisons={caseComplete.comparisons || []}
              history={caseComplete.history?.historical_incidents || []}
              baselineComplaints={
                caseComplete.complaints?.length || caseComplete.cluster?.complaint_count || 188
              }
              onRefresh={handleRefresh}
              onNavigateMemory={() => setActiveTab("MEMORY")}
            />
          )}

          {activeTab === "MEMORY" && (
            <MemoryView
              caseId={caseData.case_id}
              memory={caseComplete.memory}
              site={caseComplete.site}
              workOrder={caseComplete.work_order}
              verification={caseComplete.verification}
              history={caseComplete.history?.historical_incidents || []}
              outcomes={caseComplete.outcomes || []}
              learnings={caseComplete.learnings || []}
              baselineComplaints={
                caseComplete.complaints?.length || caseComplete.cluster?.complaint_count || 188
              }
              onRefresh={handleRefresh}
              onNavigateLearn={() => setActiveTab("LEARN")}
            />
          )}

          {activeTab === "LEARN" && (
            <LearnView
              caseId={caseData.case_id}
              complaintsCount={
                caseComplete.complaints?.length || caseComplete.cluster?.complaint_count || 188
              }
              evidence={caseComplete.evidence || []}
              history={caseComplete.history?.historical_incidents || []}
              outcomes={caseComplete.outcomes || []}
              learnings={caseComplete.learnings || []}
              onRefresh={handleRefresh}
              onNavigateMemory={() => setActiveTab("MEMORY")}
            />
          )}
        </main>
      </div>
    </div>
  );
}
