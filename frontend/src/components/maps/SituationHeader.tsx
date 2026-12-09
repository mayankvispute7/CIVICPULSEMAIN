"use client";

import { useQuery } from "@tanstack/react-query";
import { clustersApi } from "@/services/api";
import { computeSituationSummary } from "@/lib/clusterMetrics";

const nf = new Intl.NumberFormat("en-US");

export function SituationHeader() {
  const { data, isLoading } = useQuery({
    queryKey: ["clusters"],
    queryFn: () => clustersApi.getClusters(),
  });

  const summary = computeSituationSummary(data?.clusters, data?.total);

  return (
    <header className="px-4 sm:px-6 py-3.5 border-b border-[#DDE2DA] bg-white flex flex-col md:flex-row md:items-center md:justify-between gap-3 shrink-0 z-20">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-lg sm:text-xl font-bold text-[#111827] tracking-tight">
            Infrastructure Situation
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE2DA] bg-[#F6F7F4] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1D4ED8]" aria-hidden="true" />
            Hybrid Geospatial Intelligence
          </span>
        </div>
        <p className="text-xs sm:text-sm text-[#64748B] mt-0.5 truncate">
          Clustered municipal failure hotspots across Pune wards with OpenStreetMap road &amp; locality labels.
        </p>
      </div>

      <div className="flex items-stretch gap-2.5 sm:gap-3 shrink-0">
        <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3.5 py-2 min-w-[108px]">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
            Complaints
          </span>
          <span className="mt-0.5 block text-lg font-bold text-[#111827] tabular-nums">
            {isLoading ? "…" : nf.format(summary.totalClusteredComplaints)}
          </span>
        </div>

        <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3.5 py-2 min-w-[118px]">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
            Failure Clusters
          </span>
          <span className="mt-0.5 block text-lg font-bold text-[#111827] tabular-nums">
            {isLoading ? "…" : nf.format(summary.totalClusters)}
          </span>
        </div>

        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 min-w-[126px]">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#991B1B]">
            High Risk Clusters
          </span>
          <span className="mt-0.5 block text-lg font-bold text-[#B91C1C] tabular-nums">
            {isLoading ? "…" : nf.format(summary.highRiskClusters)}
          </span>
        </div>
      </div>
    </header>
  );
}
