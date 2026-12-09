"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  CloudRain,
  Waves,
  Mountain,
  AlertOctagon,
  Droplets,
  Car,
  MessageSquareWarning,
  RotateCcw,
  Info,
} from "lucide-react";
import { ProvenanceBadge } from "./CasePrimitives";

interface ChainNodeInput {
  step?: number;
  node: string;
  type?: string;
  evidence_supported?: boolean;
  confidence?: number;
  data_truth?: string;
}

const DEFAULT_WATERLOGGING_CHAIN: ChainNodeInput[] = [
  { step: 1, node: "Heavy Rainfall", type: "trigger", evidence_supported: true, confidence: 0.78, data_truth: "SYNTHETIC_DATA" },
  { step: 2, node: "High Runoff", type: "mechanism", evidence_supported: true, confidence: 0.7, data_truth: "MODEL_ESTIMATION" },
  { step: 3, node: "Terrain Depression", type: "condition", evidence_supported: true, confidence: 0.7, data_truth: "SYNTHETIC_DATA" },
  { step: 4, node: "Drainage Bottleneck", type: "mechanism", evidence_supported: true, confidence: 0.65, data_truth: "MODEL_ESTIMATION" },
  { step: 5, node: "Water Accumulation", type: "effect", evidence_supported: true, confidence: 0.8, data_truth: "EVIDENCE" },
  { step: 6, node: "Road Disruption", type: "impact", evidence_supported: true, confidence: 0.85, data_truth: "EVIDENCE" },
  { step: 7, node: "Multiple Complaints", type: "observation", evidence_supported: true, confidence: 0.95, data_truth: "EVIDENCE" },
];

const STAGE_DETAILS: Record<
  string,
  {
    epistemic: "OBSERVED" | "ESTIMATED" | "HYPOTHESIS";
    explanation: string;
    evidenceRef: string;
  }
> = {
  "Heavy Rainfall": {
    epistemic: "ESTIMATED",
    explanation: "4 intense rainfall events (avg 65mm, peak 112mm) correlated with complaint spikes.",
    evidenceRef: "Rainfall correlation analysis (Synthetic gridded weather)",
  },
  "High Runoff": {
    epistemic: "ESTIMATED",
    explanation: "Urban impervious cover (assumed 0.75 runoff coefficient) accelerates surface flow.",
    evidenceRef: "Rational-method drainage screening model",
  },
  "Terrain Depression": {
    epistemic: "ESTIMATED",
    explanation: "Low-gradient bowl (~1.8% slope at 560m elevation) concentrates stormwater ponding.",
    evidenceRef: "30m DEM terrain analysis (Synthetic DEM)",
  },
  "Drainage Bottleneck": {
    epistemic: "HYPOTHESIS",
    explanation: "Estimated 0.56 m³/s effective capacity (0.67 ratio) insufficient for 1.20 m³/s peak demand.",
    evidenceRef: "Leading Hypothesis · Requires field drain survey",
  },
  "Water Accumulation": {
    epistemic: "OBSERVED",
    explanation: "Standing water reported across inlets, carriageways, and low-lying residential frontage.",
    evidenceRef: "Waterlogging & flooding complaint reports",
  },
  "Road Disruption": {
    epistemic: "OBSERVED",
    explanation: "Submerged road segments trigger traffic bottlenecks, stranded commuters, and potholes.",
    evidenceRef: "Traffic & pedestrian disruption cluster reports",
  },
  "Multiple Complaints": {
    epistemic: "OBSERVED",
    explanation: "188 clustered reports across 1,270m perimeter trigger systemic failure classification.",
    evidenceRef: "Civic Pulse DBSCAN spatial-temporal cluster",
  },
};

function getNodeIcon(label: string) {
  const l = label.toLowerCase();
  if (l.includes("rain")) return CloudRain;
  if (l.includes("runoff")) return Waves;
  if (l.includes("terrain")) return Mountain;
  if (l.includes("bottleneck") || l.includes("drain")) return AlertOctagon;
  if (l.includes("accumulation") || l.includes("water")) return Droplets;
  if (l.includes("road") || l.includes("traffic")) return Car;
  return MessageSquareWarning;
}

export function FailureChainAnimated({ chain }: { chain?: ChainNodeInput[] }) {
  const prefersReducedMotion = useReducedMotion();
  const nodes = chain && chain.length > 0 ? chain : DEFAULT_WATERLOGGING_CHAIN;

  const [revealedCount, setRevealedCount] = useState(1);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [replayNonce, setReplayNonce] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) {
      return;
    }
    const interval = setInterval(() => {
      setRevealedCount((prev) => {
        if (prev >= nodes.length) {
          clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 450);
    return () => clearInterval(interval);
  }, [nodes.length, prefersReducedMotion, replayNonce]);

  const effectiveRevealed = prefersReducedMotion ? nodes.length : revealedCount;

  const activeNode = nodes[Math.min(selectedIdx, nodes.length - 1)];
  const activeMeta = STAGE_DETAILS[activeNode?.node] || {
    epistemic: activeNode?.evidence_supported ? "OBSERVED" : "HYPOTHESIS",
    explanation: `${activeNode?.type || "Mechanism"} stage in the infrastructure failure chain.`,
    evidenceRef: "Case evidence ledger",
  };

  return (
    <section
      id="failure-chain"
      className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EEF1EC]">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827]">
              Sequential Failure Chain
            </h3>
            <ProvenanceBadge truth="MODEL_ESTIMATION" />
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            Inspect each stage from rainfall trigger to complaint surge. Correlation does not prove sole causation without physical survey.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setRevealedCount(1);
            setReplayNonce((n) => n + 1);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDE2DA] bg-[#F6F7F4] hover:bg-[#EEF1EC] px-3 py-1.5 text-xs font-semibold text-[#374151] transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Replay Chain
        </button>
      </div>

      {/* Horizontal / Wrapping Animated Pipeline */}
      <div className="mt-5 overflow-x-auto cp-scrollbar pb-2">
        <div className="flex items-stretch min-w-[780px]">
          {nodes.map((node, idx) => {
            const isRevealed = idx < effectiveRevealed;
            const isSelected = idx === selectedIdx;
            const Icon = getNodeIcon(node.node);
            const meta = STAGE_DETAILS[node.node];
            const epistemic = meta?.epistemic || "ESTIMATED";
            const confPct = Math.round((node.confidence ?? 0.7) * 100);

            return (
              <div key={`${node.node}-${idx}`} className="flex items-center flex-1 min-w-0">
                <motion.button
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={
                    isRevealed
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0.2, y: 4 }
                  }
                  transition={{ duration: 0.3 }}
                  className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    isSelected
                      ? "border-[#1D4ED8] bg-[#EFF4FF] shadow-xs"
                      : isRevealed
                      ? "border-[#DDE2DA] bg-[#F6F7F4]/70 hover:bg-[#F6F7F4]"
                      : "border-[#EEF1EC] bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className="font-mono text-[10px] font-bold text-[#64748B]">
                      0{idx + 1}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                        epistemic === "OBSERVED"
                          ? "bg-[#F0FDFA] text-[#0F766E]"
                          : epistemic === "HYPOTHESIS"
                          ? "bg-[#FFFBEB] text-[#B45309]"
                          : "bg-[#EFF4FF] text-[#1D4ED8]"
                      }`}
                    >
                      {epistemic}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSelected ? "text-[#1D4ED8]" : "text-[#4B5563]"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-bold text-[#111827] leading-tight line-clamp-2">
                      {node.node}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[10px] text-[#64748B] font-mono tabular-nums">
                    <span>{node.type || "stage"}</span>
                    <span>{confPct}%</span>
                  </div>
                </motion.button>

                {idx < nodes.length - 1 && (
                  <div className="w-6 shrink-0 flex items-center justify-center relative">
                    <div className="h-0.5 w-full bg-[#DDE2DA]" />
                    <motion.div
                      className="absolute left-0 h-0.5 bg-[#1D4ED8]"
                      initial={false}
                      animate={{ width: idx < effectiveRevealed - 1 ? "100%" : "0%" }}
                      transition={{ duration: 0.35 }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Stage Explanation Drawer */}
      {activeNode && (
        <div className="mt-4 rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#111827]">
                Stage {selectedIdx + 1}: {activeNode.node}
              </span>
              <ProvenanceBadge
                truth={activeNode.data_truth || (activeMeta.epistemic === "OBSERVED" ? "EVIDENCE" : "MODEL_ESTIMATION")}
              />
              <span className="font-mono text-[11px] font-semibold text-[#4B5563] tabular-nums">
                {Math.round((activeNode.confidence ?? 0.7) * 100)}% stage confidence
              </span>
            </div>
            <p className="text-xs text-[#374151] leading-relaxed">
              {activeMeta.explanation}
            </p>
          </div>

          <div className="shrink-0 rounded-lg border border-[#DDE2DA] bg-white px-3 py-2 text-[11px] text-[#4B5563] flex items-center gap-2">
            <Info className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
            <span>{activeMeta.evidenceRef}</span>
          </div>
        </div>
      )}
    </section>
  );
}
