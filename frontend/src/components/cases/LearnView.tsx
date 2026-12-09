"use client";

import { useState } from "react";
import {
  BookCheck,
  CheckCircle2,
  XCircle,
  Edit3,
  PlusCircle,
  AlertTriangle,
  HelpCircle,
  Sparkles,
  Loader2,
  ArrowRight,
  Info,
} from "lucide-react";
import {
  EvidenceResponse,
  HistoricalIncidentResponse,
  LearningRecordResponse,
  OutcomeResponse,
} from "@/types/api";
import { outcomesApi } from "@/services/api/outcomes";
import { ProvenanceBadge } from "./CasePrimitives";

export function LearnView({
  caseId,
  complaintsCount = 188,
  evidence = [],
  history = [],
  outcomes = [],
  learnings = [],
  onRefresh,
  onNavigateMemory,
}: {
  caseId: string;
  complaintsCount?: number;
  evidence?: EvidenceResponse[];
  history?: HistoricalIncidentResponse[];
  outcomes?: OutcomeResponse[];
  learnings?: LearningRecordResponse[];
  onRefresh: () => Promise<void> | void;
  onNavigateMemory?: () => void;
}) {
  const [newTitle, setNewTitle] = useState(
    "Routine desilting alone does not eliminate storm-drain bottlenecks in low-lying Aundh-Baner stretches"
  );
  const [newDesc, setNewDesc] = useState(
    "Four prior reactive cleanings relapsed within 45–180 days. Interventions addressing inlet rehabilitation or conduit capacity align with longer monsoon relief."
  );
  const [newRecommendation, setNewRecommendation] = useState(
    "Require CCTV drainage survey and structural inlet capacity check before closing chronic waterlogging cases."
  );
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const verifiedLessons = learnings.filter((l) => l.learning_type === "verified_lesson");
  const rejectedLessons = learnings.filter((l) => l.learning_type === "rejected_suggestion");
  const candidateLessons = learnings.filter(
    (l) => l.learning_type !== "verified_lesson" && l.learning_type !== "rejected_suggestion"
  );

  const handleCreateLesson = async () => {
    if (!newTitle.trim()) return;
    setCreating(true);
    setFeedback(null);
    try {
      await outcomesApi.createLearning(caseId, {
        title: newTitle.trim(),
        description: newDesc.trim(),
        intervention_type: "drainage_structural_policy",
        recommendations: newRecommendation.trim() ? [newRecommendation.trim()] : [],
        evidence_ids: evidence.slice(0, 2).map((e) => e.evidence_id),
      });
      await onRefresh();
      setFeedback({
        type: "success",
        text: "Draft lesson saved as AI/Candidate review item. Approve below to promote to verified Infrastructure Memory.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to create institutional lesson.",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleReviewAction = async (
    learningId: string,
    action: "APPROVE" | "REJECT" | "EDIT",
    payload?: { title?: string; description?: string }
  ) => {
    setBusyId(learningId);
    setFeedback(null);
    try {
      await outcomesApi.reviewLearning(learningId, {
        action,
        title: payload?.title,
        description: payload?.description,
      });
      setEditingId(null);
      await onRefresh();
      setFeedback({
        type: "success",
        text:
          action === "APPROVE"
            ? "Lesson APPROVED and promoted into verified institutional learning."
            : action === "REJECT"
            ? "Suggestion marked REJECTED and excluded from verified memory."
            : "Lesson updated and saved.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to update learning record.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
            <span>Stage 10 · What Did We Learn?</span>
            <ProvenanceBadge truth={verifiedLessons.length > 0 ? "VERIFIED" : "AI_GENERATED"} />
          </div>
          <h2 className="text-xl font-bold text-[#111827] mt-1 tracking-tight">
            Post-Investigation Review &amp; Human-Gated Institutional Learning
          </h2>
          <p className="text-sm text-[#4B5563] mt-0.5 max-w-3xl">
            Synthesize confirmed findings, unresolved uncertainties, repeated failure modes, and proposed lessons. Only human-approved lessons supported by evidence become verified Infrastructure Memory.
          </p>
        </div>

        {onNavigateMemory && (
          <button
            type="button"
            onClick={onNavigateMemory}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE2DA] bg-white hover:bg-[#F6F7F4] px-4 py-2 text-xs font-semibold text-[#111827] cursor-pointer"
          >
            Inspect Infrastructure Memory
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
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

      {/* Three Epistemic Columns: Established / Disproven / Uncertain */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <section className="rounded-2xl border border-[#99F6E4] bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F766E] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              What Investigation Established
            </h3>
            <ProvenanceBadge truth="REAL_DATA" />
          </div>
          <ul className="space-y-2 text-xs text-[#1F2937] leading-relaxed list-disc pl-4">
            <li>
              <strong>{complaintsCount} spatial complaints</strong> concentrate along the 1,270m Baner Road corridor during heavy rainfall spells.
            </li>
            <li>
              <strong>{evidence.length} evidence entries</strong> anchor terrain ponding risk and complaint spikes to the Aundh-Baner drainage segment.
            </li>
            {outcomes.length > 0 && (
              <li>
                Post-intervention simulated trigger ({outcomes[0].trigger_event}) logged status{" "}
                <strong>{outcomes[0].status}</strong> with{" "}
                {outcomes[0].complaints_during_event} complaints.
              </li>
            )}
          </ul>
        </section>

        <section className="rounded-2xl border border-[#FECACA] bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#B91C1C] flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              Repeated Failure Patterns (Disproven Fixes)
            </h3>
            <ProvenanceBadge truth="SYNTHETIC_DATA" />
          </div>
          <ul className="space-y-2 text-xs text-[#1F2937] leading-relaxed list-disc pl-4">
            {history.length > 0 ? (
              history.slice(0, 4).map((h) => (
                <li key={h.incident_id}>
                  <strong>{h.intervention_taken}:</strong> {h.intervention_outcome || "Temporary relief"}{" "}
                  (recurred in {h.recurrence_after_days ?? "—"}d).
                </li>
              ))
            ) : (
              <li>Emergency pumping &amp; standalone drain cleaning provided only temporary relief before monsoon relapse.</li>
            )}
          </ul>
        </section>

        <section className="rounded-2xl border border-[#FDE68A] bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#92400E] flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4" aria-hidden="true" />
              What Remains Uncertain
            </h3>
            <ProvenanceBadge truth="ASSUMPTION" />
          </div>
          <ul className="space-y-2 text-xs text-[#1F2937] leading-relaxed list-disc pl-4">
            <li>Exact structural condition of buried stormwater culverts requires internal CCTV inspection.</li>
            <li>Cluster title vs category mismatch required canonical normalization to Waterlogging — Aundh-Baner.</li>
            <li>Future rainfall intensity remains non-deterministic outside simulated trigger runs.</li>
          </ul>
        </section>
      </div>

      {/* Candidate / AI-Generated Lessons (Human Review Required) + Add New Lesson */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF1EC] pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#3730A3]" aria-hidden="true" />
              Lessons Queue &amp; Verified Approvals ({learnings.length})
            </h3>
            <span className="text-[11px] font-mono text-[#4B5563]">
              Approved: {verifiedLessons.length} · Pending Review: {candidateLessons.length}
            </span>
          </div>

          {learnings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#DDE2DA] bg-[#F6F7F4] p-6 text-center text-xs text-[#64748B]">
              No lesson records saved yet. Use the form on the right to draft and approve an evidence-backed institutional lesson.
            </div>
          ) : (
            <div className="space-y-3">
              {learnings.map((rec) => {
                const isVerified = rec.learning_type === "verified_lesson";
                const isRejected = rec.learning_type === "rejected_suggestion";
                const isEditing = editingId === rec.learning_id;
                const isBusy = busyId === rec.learning_id;

                return (
                  <article
                    key={rec.learning_id}
                    className={`rounded-xl border p-4 space-y-2.5 text-xs ${
                      isVerified
                        ? "border-[#A7F3D0] bg-[#ECFDF5]/40"
                        : isRejected
                        ? "border-[#FECACA] bg-[#FEF2F2]/40 opacity-75"
                        : "border-[#C7D2FE] bg-[#EEF2FF]/35"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          isVerified
                            ? "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]"
                            : isRejected
                            ? "bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]"
                            : "bg-[#EEF2FF] text-[#3730A3] border border-[#C7D2FE]"
                        }`}
                      >
                        {isVerified
                          ? "VERIFIED INSTITUTIONAL LESSON"
                          : isRejected
                          ? "REJECTED SUGGESTION"
                          : "UNVERIFIED SUGGESTION"}
                      </span>
                      <ProvenanceBadge truth={rec.data_truth} />
                    </div>

                    {isEditing ? (
                      <div className="space-y-2 pt-1">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full rounded-lg border border-[#DDE2DA] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827]"
                        />
                        <textarea
                          rows={2}
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className="w-full rounded-lg border border-[#DDE2DA] bg-white px-3 py-1.5 text-xs text-[#111827]"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg border border-[#DDE2DA] bg-white px-3 py-1 text-[11px] font-semibold text-[#4B5563] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleReviewAction(rec.learning_id, "EDIT", {
                                title: editTitle,
                                description: editDesc,
                              })
                            }
                            className="rounded-lg bg-[#1D4ED8] px-3 py-1 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            Save Edits
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h4 className="font-bold text-sm text-[#111827]">{rec.title}</h4>
                        {rec.description && (
                          <p className="text-[#374151] leading-relaxed">{rec.description}</p>
                        )}
                        {rec.recommendations && rec.recommendations.length > 0 && (
                          <div className="text-[11px] text-[#0F766E] font-medium">
                            Recommendation: {String(rec.recommendations[0])}
                          </div>
                        )}
                      </>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/5">
                      <span className="font-mono text-[10px] text-[#64748B]">
                        Linked Evidence: {rec.evidence_ids?.length || 0} item(s)
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(rec.learning_id);
                            setEditTitle(rec.title);
                            setEditDesc(rec.description || "");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DDE2DA] bg-white hover:bg-[#F6F7F4] px-2.5 py-1 text-[11px] font-semibold text-[#374151] cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" aria-hidden="true" />
                          Edit
                        </button>

                        {!isRejected && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReviewAction(rec.learning_id, "REJECT")}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-white hover:bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-semibold text-[#B91C1C] cursor-pointer"
                          >
                            <XCircle className="w-3 h-3" aria-hidden="true" />
                            Reject
                          </button>
                        )}

                        {!isVerified && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReviewAction(rec.learning_id, "APPROVE")}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0F766E] hover:bg-[#0D9488] px-3 py-1 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <BookCheck className="w-3 h-3" aria-hidden="true" />
                            )}
                            Approve Lesson
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Draft & Submit New Lesson */}
        <section className="lg:col-span-5 rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-4">
          <div className="border-b border-[#EEF1EC] pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
              Author Case Lesson
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Draft an engineering lesson linked to Aundh-Baner evidence, then approve it to enter verified institutional memory.
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <label className="block space-y-1">
              <span className="font-semibold text-[#374151]">Lesson Title</span>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="font-semibold text-[#374151]">Evidence-Supported Explanation</span>
              <textarea
                rows={3}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="font-semibold text-[#374151]">Standard Operating Recommendation</span>
              <textarea
                rows={2}
                value={newRecommendation}
                onChange={(e) => setNewRecommendation(e.target.value)}
                className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </label>

            <button
              type="button"
              disabled={creating}
              onClick={handleCreateLesson}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#111827] hover:bg-[#1F2937] disabled:opacity-50 px-4 py-2.5 text-xs font-semibold text-white cursor-pointer"
            >
              {creating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              Save Draft Lesson for Approval
            </button>
          </div>

          {rejectedLessons.length > 0 && (
            <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-3 text-[11px] text-[#64748B]">
              {rejectedLessons.length} rejected suggestion(s) remain archived in audit log only.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
