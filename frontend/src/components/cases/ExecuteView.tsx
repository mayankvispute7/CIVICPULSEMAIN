"use client";

import { useState, useMemo } from "react";
import {
  Play,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Wrench,
  Calendar,
  MapPin,
  RefreshCw,
  Loader2,
  AlertCircle,
  GitBranch,
  History,
} from "lucide-react";
import {
  ExecutionEventResponse,
  ReplanEventResponse,
  ResolutionPlanResponse,
  TaskResponse,
  WorkOrderResponse,
} from "@/types/api";
import { executionApi } from "@/services/api/execution";
import { AnimatedNumber, ProvenanceBadge } from "./CasePrimitives";

function getTaskStatusStyle(status: string) {
  const s = (status || "").toUpperCase();
  if (s === "COMPLETED") {
    return {
      label: "Completed",
      pill: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
      bar: "bg-[#0F766E]",
    };
  }
  if (s === "IN_PROGRESS") {
    return {
      label: "In Progress",
      pill: "bg-[#EFF4FF] text-[#1D4ED8] border-[#BFDBFE]",
      bar: "bg-[#1D4ED8]",
    };
  }
  if (s === "DELAYED") {
    return {
      label: "Delayed",
      pill: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
      bar: "bg-[#DC2626]",
    };
  }
  return {
    label: "Pending",
    pill: "bg-[#F3F4F6] text-[#374151] border-[#D1D5DB]",
    bar: "bg-[#9CA3AF]",
  };
}

export function ExecuteView({
  workOrder,
  roadmap,
  tasks = [],
  replanEvents = [],
  executionEvents = [],
  onRefresh,
  onNavigateSimulate,
  onNavigateVerify,
}: {
  workOrder?: WorkOrderResponse;
  roadmap?: ResolutionPlanResponse;
  tasks: TaskResponse[];
  replanEvents?: ReplanEventResponse[];
  executionEvents?: ExecutionEventResponse[];
  onRefresh: () => Promise<void> | void;
  onNavigateSimulate?: () => void;
  onNavigateVerify?: () => void;
}) {
  const sortedTasks = useMemo(
    () => [...tasks].sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0)),
    [tasks]
  );

  const taskSeqById = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of sortedTasks) {
      map.set(t.task_id, t.sequence);
    }
    return map;
  }, [sortedTasks]);

  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [taskNotes, setTaskNotes] = useState<Record<string, string>>({});
  const [replanTaskId, setReplanTaskId] = useState<string>(sortedTasks[0]?.task_id || "");
  const [replanReason, setReplanReason] = useState<string>("Heavy rain at Aundh-Baner site");
  const [replanHours, setReplanHours] = useState<number>(12);
  const [replanning, setReplanning] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const completedCount = sortedTasks.filter((t) => t.status === "COMPLETED").length;
  const progressPct =
    sortedTasks.length > 0 ? Math.round((completedCount / sortedTasks.length) * 100) : 0;

  // Compute cumulative hour offsets for Gantt timeline
  const ganttRows = useMemo(() => {
    let cursor = 0;
    const rows = sortedTasks.map((t) => {
      const dur = Math.max(2, t.planned_duration_hours || 8);
      const start = cursor;
      const end = start + dur;
      cursor = Math.max(cursor + Math.ceil(dur * 0.6), end - 2);
      return { task: t, start, dur, end };
    });
    const totalSpan = Math.max(
      24,
      rows.reduce((m, r) => Math.max(m, r.end), 0)
    );
    return { rows, totalSpan };
  }, [sortedTasks]);

  const handleStartTask = async (taskId: string) => {
    setBusyTaskId(taskId);
    setFeedback(null);
    try {
      await executionApi.startTask(taskId);
      await onRefresh();
      setFeedback({ type: "success", text: "Task marked In Progress and logged to backend timeline." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to start task.",
      });
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleCompleteTask = async (taskId: string) => {
    setBusyTaskId(taskId);
    setFeedback(null);
    try {
      await executionApi.completeTask(taskId, taskNotes[taskId] || "Field task completed");
      await onRefresh();
      setFeedback({ type: "success", text: "Task marked Completed and persisted." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to complete task.",
      });
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleTriggerReplan = async (reasonOverride?: string, hoursOverride?: number) => {
    const targetId = replanTaskId || sortedTasks[0]?.task_id;
    if (!targetId) return;
    const reasonToUse = reasonOverride || replanReason;
    const hoursToUse = hoursOverride ?? replanHours;

    setReplanning(true);
    setFeedback(null);
    try {
      await executionApi.delayTask(targetId, reasonToUse, hoursToUse);
      await onRefresh();
      setFeedback({
        type: "success",
        text: `Logged "${reasonToUse}" (+${hoursToUse}h) and persisted revised schedule.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to persist delay & replan event.",
      });
    } finally {
      setReplanning(false);
    }
  };

  if (!workOrder) {
    return (
      <div className="rounded-2xl border border-[#DDE2DA] bg-white p-10 text-center space-y-4 shadow-xs">
        <div className="mx-auto w-12 h-12 rounded-2xl border border-[#DDE2DA] bg-[#F6F7F4] flex items-center justify-center">
          <Wrench className="w-6 h-6 text-[#1D4ED8]" aria-hidden="true" />
        </div>
        <div className="max-w-lg mx-auto space-y-1.5">
          <h2 className="text-lg font-bold text-[#111827]">No Active Work Order Generated Yet</h2>
          <p className="text-sm text-[#4B5563]">
            Select an intervention and click <strong>Accept &amp; Generate Work Order</strong> inside Stage 5 (Simulate &amp; Decision Copilot) to persist an approved resolution plan and initialize scheduled field tasks.
          </p>
        </div>
        {onNavigateSimulate && (
          <button
            type="button"
            onClick={onNavigateSimulate}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
          >
            Go to Intervention Simulator
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Work Order Summary Card */}
      <section className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EEF1EC] pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
                Stage 6 · Active Work Order &amp; Execution Roadmap
              </span>
              <span className="rounded-md border border-[#99F6E4] bg-[#F0FDFA] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0F766E] uppercase">
                {workOrder.approval_state} · {workOrder.status}
              </span>
              <ProvenanceBadge truth="REAL_DATA" />
            </div>
            <h2 className="text-xl font-bold text-[#111827] tracking-tight">{workOrder.title}</h2>
            <p className="text-xs text-[#4B5563] max-w-3xl">{workOrder.description}</p>
          </div>

          {onNavigateVerify && (
            <button
              type="button"
              onClick={onNavigateVerify}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
            >
              Upload Field Verification Evidence
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
              Work Order ID
            </div>
            <div className="font-mono font-bold text-[#111827] mt-1 truncate" title={workOrder.work_order_id}>
              {workOrder.work_order_id.slice(0, 12)}…
            </div>
          </div>

          <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1">
              <Calendar className="w-3 h-3" aria-hidden="true" />
              Planned Schedule
            </div>
            <div className="font-mono font-semibold text-[#111827] mt-1">
              {workOrder.planned_start
                ? new Date(workOrder.planned_start).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
                : "—"}{" "}
              →{" "}
              {workOrder.planned_end
                ? new Date(workOrder.planned_end).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
                : "—"}
            </div>
          </div>

          <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
              Est. Plan Budget
            </div>
            <div className="font-mono font-bold text-[#111827] mt-1">
              {roadmap?.total_estimated_cost
                ? `₹${new Intl.NumberFormat("en-IN").format(Math.round(roadmap.total_estimated_cost))}`
                : "Approved Plan"}
            </div>
          </div>

          <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1">
              <MapPin className="w-3 h-3" aria-hidden="true" />
              Site Coordinates
            </div>
            <div className="font-mono font-semibold text-[#111827] mt-1">
              {workOrder.location_lat?.toFixed(4) ?? "18.5578"}, {workOrder.location_lon?.toFixed(4) ?? "73.7852"}
            </div>
          </div>

          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF4FF] p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">
              Completion Progress
            </div>
            <div className="text-base font-bold font-mono text-[#111827] mt-0.5">
              <AnimatedNumber value={progressPct} suffix="%" />{" "}
              <span className="text-xs font-normal text-[#4B5563]">
                ({completedCount}/{sortedTasks.length})
              </span>
            </div>
          </div>
        </div>
      </section>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2 ${
            feedback.type === "success"
              ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
              : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Execution Gantt Chart */}
      <section className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF1EC] pb-3">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827]">
              Execution Gantt Timeline
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Sequential task bars reflect persisted Completed, In Progress, Delayed, and Pending states.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 text-[#047857]">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0F766E]" /> Completed
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#1D4ED8]">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#1D4ED8]" /> In Progress
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#B91C1C]">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#DC2626]" /> Delayed
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#4B5563]">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#9CA3AF]" /> Pending
            </span>
          </div>
        </div>

        <div className="space-y-2.5">
          {ganttRows.rows.map(({ task, start, dur }) => {
            const style = getTaskStatusStyle(task.status);
            const leftPct = (start / ganttRows.totalSpan) * 100;
            const widthPct = Math.max(8, (dur / ganttRows.totalSpan) * 100);
            return (
              <div key={task.task_id} className="grid grid-cols-12 gap-3 items-center text-xs">
                <div className="col-span-5 sm:col-span-4 truncate">
                  <span className="font-mono text-[10px] text-[#64748B] mr-1.5">#{task.sequence}</span>
                  <span className="font-semibold text-[#111827]">{task.title}</span>
                </div>
                <div className="col-span-5 sm:col-span-6 relative h-7 rounded-lg bg-[#F6F7F4] border border-[#EEF1EC] overflow-hidden">
                  <div
                    className={`absolute top-1 bottom-1 rounded-md ${style.bar} transition-all flex items-center px-2 text-[10px] font-mono font-bold text-white truncate`}
                    style={{ left: `${leftPct}%`, width: `${Math.min(100 - leftPct, widthPct)}%` }}
                    title={`${task.title}: ${dur}h (${style.label})`}
                  >
                    {dur}h
                  </div>
                </div>
                <div className="col-span-2 text-right">
                  <span className={`inline-flex rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${style.pill}`}>
                    {style.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Split Workspace: Field Checklist (left) + Replanning Copilot & Activity Log (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Field Checklist & Interactive Task Controls */}
        <section className="lg:col-span-7 rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#EEF1EC] pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827]">
              Field Execution Checklist ({sortedTasks.length} Tasks)
            </h3>
            <span className="text-[11px] font-mono text-[#64748B]">Persists to SQLite / PostGIS DB</span>
          </div>

          <div className="space-y-3">
            {sortedTasks.map((task) => {
              const style = getTaskStatusStyle(task.status);
              const isBusy = busyTaskId === task.task_id;
              return (
                <div
                  key={task.task_id}
                  className="rounded-xl border border-[#DDE2DA] bg-[#FBFCFA] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#64748B]">
                          Task {task.sequence}
                        </span>
                        <span className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${style.pill}`}>
                          {style.label}
                        </span>
                        <span className="font-mono text-[11px] text-[#4B5563]">
                          {task.planned_duration_hours}h planned
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-[#111827] mt-1">{task.title}</h4>
                      {task.description && (
                        <p className="text-xs text-[#4B5563] mt-0.5">{task.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {task.status === "PENDING" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStartTask(task.task_id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 px-3 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                        >
                          {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                          Start
                        </button>
                      )}
                      {task.status !== "COMPLETED" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleCompleteTask(task.task_id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0F766E] hover:bg-[#0D9488] disabled:opacity-50 px-3 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3 h-3" />
                          )}
                          Complete
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Metadata row: crew, dependencies, equipment */}
                  <div className="flex flex-wrap gap-2 text-[11px] text-[#4B5563]">
                    {task.workers && task.workers.length > 0 && (
                      <span className="rounded bg-white border border-[#DDE2DA] px-2 py-0.5">
                        Role/Crew: <strong className="text-[#111827]">{task.workers.join(", ")}</strong>
                      </span>
                    )}
                    {task.dependencies && task.dependencies.length > 0 && (
                      <span className="rounded bg-white border border-[#DDE2DA] px-2 py-0.5 inline-flex items-center gap-1">
                        <GitBranch className="w-3 h-3 text-[#64748B]" aria-hidden="true" />
                        Depends on{" "}
                        {task.dependencies
                          .map((depId) => {
                            const seq = taskSeqById.get(String(depId));
                            return seq !== undefined ? `#${seq}` : `#${String(depId).slice(0, 6)}`;
                          })
                          .join(", ")}
                      </span>
                    )}
                    {task.delay_reason && (
                      <span className="rounded bg-[#FEF2F2] border border-[#FECACA] px-2 py-0.5 text-[#B91C1C] font-medium">
                        Delay: {task.delay_reason}
                      </span>
                    )}
                  </div>

                  {task.status !== "COMPLETED" && (
                    <input
                      type="text"
                      value={taskNotes[task.task_id] ?? task.notes ?? ""}
                      onChange={(e) =>
                        setTaskNotes((prev) => ({ ...prev, [task.task_id]: e.target.value }))
                      }
                      placeholder="Field inspection note recorded on completion..."
                      className="w-full rounded-lg border border-[#DDE2DA] bg-white px-3 py-1.5 text-xs text-[#111827] placeholder-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Replanning Copilot & Persistent Timeline */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#EEF1EC] pb-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
                Replanning Copilot
              </h3>
              <span className="font-mono text-[10px] font-semibold text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 rounded">
                PERSISTS DELAY &amp; SCHEDULE
              </span>
            </div>

            <p className="text-xs text-[#4B5563]">
              Log field disruptions such as rainfall, crew absence, or material delays to update task status and generate a persisted replanning event.
            </p>

            {/* Quick scenario pills */}
            <div className="flex flex-wrap gap-2">
              {[
                { label: "Heavy rain (+12h)", reason: "Heavy rain at Aundh-Baner site", hours: 12 },
                { label: "Worker absence (+8h)", reason: "Crew shortage / worker absence", hours: 8 },
                { label: "Material delay (+18h)", reason: "RCC grating material delivery delay", hours: 18 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setReplanReason(preset.reason);
                    setReplanHours(preset.hours);
                  }}
                  className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] hover:bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-semibold text-[#92400E] transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-[#374151]">Affected Task</span>
                <select
                  value={replanTaskId || sortedTasks[0]?.task_id || ""}
                  onChange={(e) => setReplanTaskId(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                >
                  {sortedTasks.map((t) => (
                    <option key={t.task_id} value={t.task_id}>
                      #{t.sequence} — {t.title} ({t.status})
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-3 gap-2">
                <label className="col-span-2 block space-y-1">
                  <span className="font-semibold text-[#374151]">Disruption Reason</span>
                  <input
                    type="text"
                    value={replanReason}
                    onChange={(e) => setReplanReason(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-[#374151]">Hours Delay</span>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={replanHours}
                    onChange={(e) => setReplanHours(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 font-mono text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </label>
              </div>

              <button
                type="button"
                disabled={replanning || sortedTasks.length === 0}
                onClick={() => handleTriggerReplan()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#B45309] hover:bg-[#92400E] disabled:opacity-50 px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                {replanning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Log Disruption &amp; Revise Schedule
              </button>
            </div>
          </section>

          {/* Persisted Replan & Execution Activity Log */}
          <section className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2 border-b border-[#EEF1EC] pb-3">
              <History className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              Persisted Replan &amp; Execution Log
            </h3>

            {replanEvents.length === 0 && executionEvents.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                No field execution events or schedule revisions recorded yet.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[280px] overflow-y-auto cp-scrollbar pr-1">
                {replanEvents.map((rep) => (
                  <div
                    key={rep.replan_id}
                    className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/70 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-[#92400E]">
                      <span className="font-bold">REPLAN · {rep.deadline_risk || "MEDIUM"} RISK</span>
                      <span>
                        {new Date(rep.created_at).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                      </span>
                    </div>
                    <div className="font-semibold text-[#111827]">{rep.reason}</div>
                    {rep.recommended_actions?.length > 0 && (
                      <div className="text-[11px] text-[#78350F]">
                        Action: {String(rep.recommended_actions[0])}
                      </div>
                    )}
                  </div>
                ))}

                {executionEvents.slice(0, 10).map((ev) => (
                  <div
                    key={ev.event_id}
                    className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-[#64748B]">
                      <span className="font-bold text-[#1D4ED8]">{ev.event_type}</span>
                      <span>
                        {new Date(ev.timestamp).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                      </span>
                    </div>
                    <div className="text-[#111827]">{ev.description}</div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
