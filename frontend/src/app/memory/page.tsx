"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Database, Search, ShieldCheck, ArrowRight, Loader2, Clock } from "lucide-react";
import { outcomesApi } from "@/services/api/outcomes";
import { ProvenanceBadge } from "@/components/cases/CasePrimitives";

interface GlobalMemoryRecord {
  memory_id: string;
  site_id: string;
  title: string;
  summary?: string;
  location_label?: string;
  verified: boolean;
  verification_status: string;
  source_provenance?: string;
  total_complaints?: number;
  total_recurrences?: number;
  learned_patterns?: string[];
  updated_at?: string;
}

export default function MemoryDirectoryPage() {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");

  const { data, isFetching: loading } = useQuery({
    queryKey: ["global-memory-search", submittedQuery],
    queryFn: () => outcomesApi.searchMemories(submittedQuery),
  });

  const results = (data?.results || []) as GlobalMemoryRecord[];

  const runSearch = (q: string) => {
    setSubmittedQuery(q);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F4] text-[#111827]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DDE2DA] pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
              <Database className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Institutional Infrastructure Memory</span>
            </div>
            <h1 className="text-2xl font-bold text-[#111827] mt-1 tracking-tight">
              Verified Corridor Knowledge &amp; Lessons Learned
            </h1>
            <p className="text-sm text-[#4B5563] mt-1">
              Search verified site outcomes, prior recurrence patterns, and engineering lessons approved by municipal reviewers.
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

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
          className="rounded-2xl border border-[#DDE2DA] bg-white p-4 shadow-xs flex flex-wrap gap-2"
        >
          <div className="relative flex-1 min-w-[240px]">
            <Search
              className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search corridors, drainage interventions, outcomes, or lessons..."
              className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] pl-9 pr-3 py-2 text-xs text-[#111827] placeholder-[#64748B] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Search Memory
          </button>
        </form>

        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#0F766E]" aria-hidden="true" />
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DDE2DA] bg-white p-10 text-center space-y-2">
            <Database className="w-8 h-8 text-[#94A3B8] mx-auto" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#111827]">No matching Infrastructure Memory records</p>
            <p className="text-xs text-[#64748B]">
              Verify field evidence in a case workspace and save the outcome to populate institutional memory.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {results.map((item) => (
              <article
                key={item.memory_id}
                className="rounded-2xl border border-[#DDE2DA] bg-white p-5 shadow-xs space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      className={`w-4 h-4 ${item.verified ? "text-[#047857]" : "text-[#B45309]"}`}
                      aria-hidden="true"
                    />
                    <h2 className="text-base font-bold text-[#111827]">{item.title}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        item.verified
                          ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                          : "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                      }`}
                    >
                      {item.verification_status}
                    </span>
                    <ProvenanceBadge
                      truth={item.source_provenance || (item.verified ? "VERIFIED" : "MODEL_ESTIMATION")}
                    />
                  </div>
                </div>

                {item.summary && <p className="text-[#374151] leading-relaxed">{item.summary}</p>}

                <div className="flex flex-wrap gap-4 font-mono text-[11px] text-[#64748B]">
                  {item.location_label && <span>Location: {item.location_label}</span>}
                  <span>Complaints: {item.total_complaints ?? 0}</span>
                  <span>Recurrences: {item.total_recurrences ?? 0}</span>
                  {item.updated_at && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {new Date(item.updated_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                    </span>
                  )}
                </div>

                {item.learned_patterns && item.learned_patterns.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.learned_patterns.map((p, idx) => (
                      <span
                        key={idx}
                        className="rounded bg-[#F6F7F4] border border-[#DDE2DA] px-2.5 py-1 text-[11px] text-[#111827]"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
