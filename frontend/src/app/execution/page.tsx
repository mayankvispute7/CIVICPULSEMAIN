"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Wrench, MapPin, Loader2, AlertCircle } from "lucide-react";
import { casesApi } from "@/services/api/cases";
import { ProvenanceBadge, resolveCanonicalCaseTitle } from "@/components/cases/CasePrimitives";

export default function ExecutionHubPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["execution-cases"],
    queryFn: () => casesApi.getCases(0, 50),
  });

  const cases = data?.cases || [];

  return (
    <div className="min-h-screen bg-[#F6F7F4] text-[#111827]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DDE2DA] pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
              <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Municipal Field Execution Hub</span>
            </div>
            <h1 className="text-2xl font-bold text-[#111827] mt-1 tracking-tight">
              Active Work Orders &amp; Execution Tracking
            </h1>
            <p className="text-sm text-[#4B5563] mt-1">
              Select a case workspace to view or manage approved resolution plans, Gantt timelines, task checklists, and field evidence verification.
            </p>
          </div>

          <Link
            href="/cases/45b66f3e-8f71-4f1f-ae35-b56e2a67cf5b"
            className="inline-flex items-center gap-2 rounded-xl bg-[#111827] hover:bg-[#1F2937] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors"
          >
            Open Waterlogging — Aundh-Baner
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#1D4ED8]" aria-hidden="true" />
          </div>
        ) : error ? (
          <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs text-[#B91C1C] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Failed to load cases for execution tracking.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cases.map((c) => {
              const title = resolveCanonicalCaseTitle(c.title, c.failure_type);
              return (
                <Link
                  key={c.case_id}
                  href={`/cases/${c.cluster_id || c.case_id}`}
                  className="rounded-2xl border border-[#DDE2DA] bg-white hover:border-[#1D4ED8] p-5 shadow-xs transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded border border-[#BFDBFE] bg-[#EFF4FF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1D4ED8] uppercase">
                        {c.failure_type}
                      </span>
                      <ProvenanceBadge truth={c.data_truth} />
                    </div>
                    <h2 className="text-base font-bold text-[#111827]">{title}</h2>
                    {c.impact_summary && (
                      <p className="text-xs text-[#4B5563] line-clamp-2">{c.impact_summary}</p>
                    )}
                  </div>
                  <div className="pt-3 border-t border-[#EEF1EC] flex items-center justify-between text-xs font-semibold text-[#1D4ED8]">
                    <span className="inline-flex items-center gap-1 text-[#64748B] font-mono text-[11px]">
                      <MapPin className="w-3 h-3 text-[#0F766E]" aria-hidden="true" />
                      Status: {c.status}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      Execution View
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
