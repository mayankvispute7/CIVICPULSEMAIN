"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { CheckCircle2, Loader2, Sparkles, Play } from "lucide-react";

export type ProvenanceKind =
  | "REAL_DATA"
  | "EVIDENCE"
  | "OBSERVED"
  | "SYNTHETIC_DATA"
  | "MODEL_ESTIMATION"
  | "ESTIMATED"
  | "ASSUMPTION"
  | "ASSUMED"
  | "AI_GENERATED"
  | "VERIFIED";

const PROVENANCE_STYLES: Record<
  string,
  { label: string; className: string; title: string }
> = {
  REAL_DATA: {
    label: "OBSERVED · REAL DATA",
    className: "bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]",
    title: "Directly recorded in complaint or field records",
  },
  EVIDENCE: {
    label: "EVIDENCE",
    className: "bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]",
    title: "Grounded in collected case evidence",
  },
  OBSERVED: {
    label: "OBSERVED",
    className: "bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]",
    title: "Directly observed record",
  },
  SYNTHETIC_DATA: {
    label: "SYNTHETIC DATA",
    className: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
    title: "Synthetic demonstration record, not real-world telemetry",
  },
  MODEL_ESTIMATION: {
    label: "ESTIMATED · MODEL",
    className: "bg-[#EFF4FF] text-[#1D4ED8] border-[#BFDBFE]",
    title: "Screening-level calculation from backend model",
  },
  ESTIMATED: {
    label: "ESTIMATED",
    className: "bg-[#EFF4FF] text-[#1D4ED8] border-[#BFDBFE]",
    title: "Model estimate subject to assumptions",
  },
  ASSUMPTION: {
    label: "ASSUMED",
    className: "bg-[#F3F4F6] text-[#374151] border-[#D1D5DB]",
    title: "Explicit engineering or modelling assumption",
  },
  ASSUMED: {
    label: "ASSUMED",
    className: "bg-[#F3F4F6] text-[#374151] border-[#D1D5DB]",
    title: "Explicit engineering or modelling assumption",
  },
  AI_GENERATED: {
    label: "AI-GENERATED (UNVERIFIED)",
    className: "bg-[#EEF2FF] text-[#3730A3] border-[#C7D2FE]",
    title: "AI-generated suggestion; requires human verification",
  },
  VERIFIED: {
    label: "VERIFIED",
    className: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
    title: "Confirmed by supporting evidence and human review",
  },
};

export function ProvenanceBadge({
  truth,
  className = "",
}: {
  truth?: string | null;
  className?: string;
}) {
  const key = (truth || "MODEL_ESTIMATION").toUpperCase().replace(/\s+/g, "_");
  const style = PROVENANCE_STYLES[key] || {
    label: key.replace(/_/g, " "),
    className: "bg-[#F3F4F6] text-[#374151] border-[#D1D5DB]",
    title: "Data provenance classification",
  };

  return (
    <span
      translate="no"
      title={style.title}
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${style.className} ${className}`}
    >
      {style.label}
    </span>
  );
}

export function AnimatedNumber({
  value,
  durationMs = 750,
  suffix = "",
  prefix = "",
  decimals = 0,
}: {
  value: number;
  durationMs?: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (prefersReducedMotion) {
      return;
    }

    let frameId = 0;
    const start = performance.now();
    const initial = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = initial + (value - initial) * eased;
      setDisplay(current);
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, durationMs, prefersReducedMotion]);

  const effectiveValue = prefersReducedMotion ? value : display;
  const formatted =
    decimals > 0
      ? effectiveValue.toFixed(decimals)
      : new Intl.NumberFormat("en-IN").format(Math.round(effectiveValue));

  return (
    <span className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export interface IntelligenceStep {
  id: string;
  message: string;
  result: string;
  sourceLabel: string;
  targetAnchor?: string;
}

export function IntelligenceProgressStrip({
  steps,
  mode = "DEMO",
  title = "Intelligence Screening Trace",
  onSelectTarget,
}: {
  steps: IntelligenceStep[];
  mode?: "LIVE" | "DEMO";
  title?: string;
  onSelectTarget?: (anchorId: string) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) {
      return;
    }
    // ~5.2s total across all steps (~700ms per step)
    const stepMs = Math.max(450, Math.floor(5200 / Math.max(1, steps.length)));
    const timer = setInterval(() => {
      setActiveIdx((prev) => {
        if (prev >= steps.length) {
          clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, stepMs);
    return () => clearInterval(timer);
  }, [steps.length, prefersReducedMotion, replayKey]);

  const currentIdx = prefersReducedMotion ? steps.length : activeIdx;
  const isComplete = currentIdx >= steps.length;

  return (
    <div className="rounded-xl border border-[#DDE2DA] bg-white p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EEF1EC]">
        <div className="flex items-center gap-2">
          {isComplete ? (
            <CheckCircle2 className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
          ) : (
            <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
          )}
          <span className="text-xs font-bold uppercase tracking-wider text-[#111827]">
            {title}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-[#DDE2DA] bg-[#F6F7F4] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#4B5563]">
            <Sparkles className="h-2.5 w-2.5 text-[#1D4ED8]" aria-hidden="true" />
            {mode === "DEMO" ? "DEMO SEQUENCE (~5s)" : "LIVE API"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setActiveIdx(0);
            setReplayKey((k) => k + 1);
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-[#DDE2DA] bg-[#F6F7F4] hover:bg-[#EEF1EC] px-2.5 py-1 text-[11px] font-semibold text-[#374151] transition-colors cursor-pointer"
        >
          <Play className="h-3 w-3" aria-hidden="true" />
          Replay Screening
        </button>
      </div>

      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
        {steps.map((step, idx) => {
          const done = idx < currentIdx;
          const running = idx === currentIdx && !isComplete;
          return (
            <div
              key={step.id}
              className={`rounded-lg border px-3 py-2 text-xs transition-colors ${
                done
                  ? "border-[#DDE2DA] bg-[#F6F7F4]/70 text-[#111827]"
                  : running
                  ? "border-[#BFDBFE] bg-[#EFF4FF] text-[#1D4ED8]"
                  : "border-[#EEF1EC] bg-white text-[#94A3B8]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold truncate">{step.message}</span>
                <span className="font-mono text-[10px] shrink-0">
                  {done ? "DONE" : running ? "RUNNING" : "QUEUED"}
                </span>
              </div>
              {done && (
                <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#4B5563]">
                  <span className="truncate">{step.result}</span>
                  {step.targetAnchor && onSelectTarget ? (
                    <button
                      type="button"
                      onClick={() => onSelectTarget(step.targetAnchor!)}
                      className="font-semibold text-[#1D4ED8] hover:underline shrink-0 cursor-pointer"
                    >
                      {step.sourceLabel}
                    </button>
                  ) : (
                    <span className="font-mono text-[10px] text-[#64748B] shrink-0">
                      {step.sourceLabel}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Normalize legacy "Traffic Disruption Case - Aundh-Baner" title to
 * canonical "Waterlogging — Aundh-Baner" when failure_type is WATERLOGGING.
 */
export function resolveCanonicalCaseTitle(
  rawTitle?: string | null,
  failureType?: string | null
): string {
  const title = rawTitle || "Infrastructure Case";
  if (
    failureType === "WATERLOGGING" &&
    title.toLowerCase().includes("traffic disruption")
  ) {
    const area = title.includes("-") ? title.split("-").slice(1).join("-").trim() : "Aundh-Baner";
    return `Waterlogging — ${area}`;
  }
  return title;
}
