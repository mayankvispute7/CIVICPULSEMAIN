"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Search, ArrowRight, FolderKanban, AlertCircle, Loader2 } from "lucide-react";
import { casesApi } from "@/services/api/cases";
import { ProvenanceBadge, resolveCanonicalCaseTitle } from "./CasePrimitives";

export function CasesList() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const { data, isLoading, error } = useQuery({
    queryKey: ["cases-list"],
    queryFn: () => casesApi.getCases(0, 100),
  });

  const cases = useMemo(() => data?.cases || [], [data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      const displayTitle = resolveCanonicalCaseTitle(c.title, c.failure_type).toLowerCase();
      const matchesQ =
        !q ||
        displayTitle.includes(q) ||
        (c.failure_type || "").toLowerCase().includes(q) ||
        (c.impact_summary || "").toLowerCase().includes(q);
      const matchesStatus = statusFilter === "ALL" || c.status === statusFilter;
      return matchesQ && matchesStatus;
    });
  }, [cases, search, statusFilter]);

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-[#64748B]">
        <Loader2 className="w-6 h-6 animate-spin text-[#1D4ED8] mb-2" aria-hidden="true" />
        <span className="text-xs font-medium">Loading failure cases…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-6 text-xs text-[#B91C1C] flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Failed to load cases: {error instanceof Error ? error.message : "Backend error"}</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-[#DDE2DA] bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter cases by corridor, failure type, or summary..."
            className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] pl-9 pr-3 py-2 text-xs text-[#111827] placeholder-[#64748B] focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["ALL", "OPEN", "IN_PROGRESS", "RESOLVED"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === st
                  ? "bg-[#111827] text-white"
                  : "border border-[#DDE2DA] bg-[#F6F7F4] text-[#4B5563] hover:text-[#111827]"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Case Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DDE2DA] bg-white p-10 text-center space-y-2">
          <FolderKanban className="w-8 h-8 text-[#94A3B8] mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#111827]">No matching failure cases</p>
          <p className="text-xs text-[#64748B]">
            Adjust filters or open a cluster directly from the Situation Map to investigate a corridor.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => {
            const title = resolveCanonicalCaseTitle(c.title, c.failure_type);
            return (
              <Link
                key={c.case_id}
                href={`/cases/${c.cluster_id || c.case_id}`}
                className="group rounded-2xl border border-[#DDE2DA] bg-white hover:border-[#1D4ED8] p-5 shadow-xs transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded border border-[#BFDBFE] bg-[#EFF4FF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1D4ED8] uppercase">
                      {c.failure_type}
                    </span>
                    <ProvenanceBadge truth={c.data_truth} />
                  </div>
                  <h3 className="text-base font-bold text-[#111827] group-hover:text-[#1D4ED8] transition-colors">
                    {title}
                  </h3>
                  {c.impact_summary && (
                    <p className="text-xs text-[#4B5563] line-clamp-2 leading-relaxed">
                      {c.impact_summary}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#EEF1EC] flex items-center justify-between text-xs">
                  <div className="font-mono text-[11px] text-[#64748B]">
                    Conf: <strong className="text-[#111827]">{Math.round((c.confidence || 0) * 100)}%</strong>{" "}
                    · Recurrences: <strong className="text-[#B45309]">{c.recurrence_count}</strong>
                  </div>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8]">
                    Open
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
