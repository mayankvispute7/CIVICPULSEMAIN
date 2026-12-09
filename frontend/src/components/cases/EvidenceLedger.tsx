"use client";

import { ShieldCheck, Database, Camera, CloudRain, AlertTriangle, FileText, Clock } from "lucide-react";
import { EvidenceResponse } from "@/types/api";
import { ProvenanceBadge } from "./CasePrimitives";

function getIcon(type: string) {
  const t = type.toUpperCase();
  if (t.includes("SATELLITE") || t.includes("EO") || t.includes("TERRAIN")) {
    return <Database className="w-4 h-4" aria-hidden="true" />;
  }
  if (t.includes("PHOTO")) return <Camera className="w-4 h-4" aria-hidden="true" />;
  if (t.includes("RAIN")) return <CloudRain className="w-4 h-4" aria-hidden="true" />;
  return <FileText className="w-4 h-4" aria-hidden="true" />;
}

export function EvidenceLedger({ evidence = [] }: { evidence: EvidenceResponse[] }) {
  return (
    <section
      id="evidence-ledger"
      className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EEF1EC]">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827]">
            Evidence Ledger
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Every evidence record preserves provenance, confidence, source, and explicit limitations.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-1 text-[11px] font-semibold text-[#0F766E]">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          Audit Trail Active ({evidence.length})
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {evidence.map((item) => {
          const confPct = Math.round((item.confidence || 0) * 100);
          const timestampLabel = item.timestamp
            ? new Date(item.timestamp).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              })
            : "Timestamp not recorded";

          return (
            <article
              key={item.evidence_id}
              className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4]/60 p-4 hover:bg-white transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-lg border border-[#BFDBFE] bg-[#EFF4FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                    {getIcon(item.type)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-mono text-[11px] font-bold uppercase text-[#374151]">
                        {item.type}
                      </span>
                      <ProvenanceBadge truth={item.data_truth} />
                    </div>
                    <h4 className="font-bold text-[#111827] text-sm leading-snug">
                      {item.title}
                    </h4>
                    {item.description && (
                      <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">
                        {item.description}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#64748B]">
                      <span>
                        Source: <strong className="text-[#374151]">{item.source}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {timestampLabel}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end gap-2 sm:gap-0.5">
                  <div className="text-lg font-bold text-[#111827] tabular-nums">
                    {confPct}%
                  </div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Confidence
                  </div>
                </div>
              </div>

              {/* Assumptions & Limitations */}
              {((item.assumptions && item.assumptions.length > 0) ||
                (item.limitations && item.limitations.length > 0)) && (
                <div className="mt-3 pt-3 border-t border-[#DDE2DA] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {item.assumptions && item.assumptions.length > 0 && (
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#4B5563] mb-1">
                        Assumptions
                      </div>
                      <ul className="list-disc pl-4 space-y-0.5 text-[#4B5563]">
                        {item.assumptions.map((a, i) => (
                          <li key={i}>{String(a)}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {item.limitations && item.limitations.length > 0 && (
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#B45309] mb-1 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                        Limitations
                      </div>
                      <ul className="list-disc pl-4 space-y-0.5 text-[#4B5563]">
                        {item.limitations.map((lim, i) => (
                          <li key={i}>{String(lim)}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}

        {evidence.length === 0 && (
          <div className="text-center p-8 text-xs text-[#64748B] border border-dashed border-[#DDE2DA] rounded-xl">
            No evidence records found for this case.
          </div>
        )}
      </div>
    </section>
  );
}
