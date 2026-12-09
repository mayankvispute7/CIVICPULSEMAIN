"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowUpRight, RotateCcw } from "lucide-react";
import type { ClusterResponse } from "@/types/api";
import { getClusterRiskTier } from "@/lib/clusterMetrics";

export const CLUSTER_EXPLORER_PAGE_SIZE = 5;

interface ClusterListProps {
  clusters: ClusterResponse[];
  totalClusters: number;
  isLoading: boolean;
  page: number;
  onPageChange: (nextPage: number) => void;
  selectedClusterId: string | null;
  onSelectCluster: (clusterId: string) => void;
  onResetOverview: () => void;
}

const nf = new Intl.NumberFormat("en-US");

export function ClusterList({
  clusters,
  totalClusters,
  isLoading,
  page,
  onPageChange,
  selectedClusterId,
  onSelectCluster,
  onResetOverview,
}: ClusterListProps) {
  const totalPages = Math.max(1, Math.ceil(clusters.length / CLUSTER_EXPLORER_PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIdx = (safePage - 1) * CLUSTER_EXPLORER_PAGE_SIZE;
  const visibleClusters = clusters.slice(
    startIdx,
    startIdx + CLUSTER_EXPLORER_PAGE_SIZE
  );

  const rangeStart = clusters.length === 0 ? 0 : startIdx + 1;
  const rangeEnd = Math.min(startIdx + CLUSTER_EXPLORER_PAGE_SIZE, clusters.length);

  return (
    <aside
      aria-label="Cluster Explorer"
      className="h-full flex flex-col bg-white text-[#111827] border-t lg:border-t-0 lg:border-l border-[#DDE2DA]"
    >
      {/* Explorer Header */}
      <div className="px-4 py-3.5 border-b border-[#DDE2DA] bg-[#F6F7F4]/75 flex items-center justify-between gap-2 shrink-0">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-[#4B5563]">
            Cluster Explorer
          </h2>
          <div className="mt-0.5 text-sm font-semibold text-[#111827] tabular-nums">
            {isLoading ? "Loading…" : `${nf.format(totalClusters)} Failure Clusters`}
          </div>
        </div>

        {selectedClusterId && (
          <button
            type="button"
            onClick={onResetOverview}
            className="inline-flex items-center gap-1 rounded-lg border border-[#DDE2DA] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#374151] hover:bg-[#F6F7F4] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      {/* Paginated 4-5 Cluster Entries */}
      <div className="flex-1 overflow-y-auto cp-scrollbar divide-y divide-[#EEF1EC]">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: CLUSTER_EXPLORER_PAGE_SIZE }).map((_, idx) => (
              <div
                key={idx}
                className="h-24 rounded-xl border border-[#EEF1EC] bg-[#F6F7F4] animate-pulse"
              />
            ))}
          </div>
        ) : visibleClusters.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#64748B]">
            No active failure clusters available.
          </div>
        ) : (
          visibleClusters.map((cluster) => {
            const isSelected = selectedClusterId === cluster.cluster_id;
            const riskTier = getClusterRiskTier(cluster);
            const confidencePct = Math.round(cluster.confidence * 100);

            return (
              <div
                key={cluster.cluster_id}
                className={`transition-colors ${
                  isSelected
                    ? "bg-[#EFF4FF] border-l-4 border-l-[#1D4ED8]"
                    : "hover:bg-[#F6F7F4]/80 border-l-4 border-l-transparent"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectCluster(cluster.cluster_id)}
                  aria-pressed={isSelected}
                  className="w-full text-left px-4 py-3.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-mono text-[11px] font-semibold text-[#1D4ED8]">
                      #{cluster.cluster_id.slice(0, 8).toUpperCase()}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                        riskTier === "high"
                          ? "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]"
                          : riskTier === "elevated"
                          ? "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]"
                          : "bg-[#F6F7F4] text-[#4B5563] border-[#DDE2DA]"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          riskTier === "high"
                            ? "bg-[#DC2626]"
                            : riskTier === "elevated"
                            ? "bg-[#D97706]"
                            : "bg-[#2563EB]"
                        }`}
                        aria-hidden="true"
                      />
                      {riskTier === "high"
                        ? "High Risk"
                        : riskTier === "elevated"
                        ? "Elevated"
                        : "Standard"}
                    </span>
                  </div>

                  <h3 className="text-[13px] font-semibold text-[#111827] leading-snug line-clamp-2">
                    {cluster.title}
                  </h3>

                  <div className="mt-2.5 flex items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#64748B] block">
                        Complaints
                      </span>
                      <span className="text-sm font-bold text-[#111827] tabular-nums">
                        {nf.format(cluster.complaint_count)}
                      </span>
                    </div>

                    <div className="flex-1 max-w-[140px]">
                      <div className="flex items-center justify-between text-[10px] mb-1">
                        <span className="uppercase tracking-wider text-[#64748B]">
                          Confidence
                        </span>
                        <span className="font-mono font-semibold text-[#0F766E] tabular-nums">
                          {confidencePct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#DDE2DA] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            confidencePct >= 70
                              ? "bg-[#0F766E]"
                              : confidencePct >= 45
                              ? "bg-[#1D4ED8]"
                              : "bg-[#64748B]"
                          }`}
                          style={{ width: `${Math.min(100, Math.max(4, confidencePct))}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </button>

                {isSelected && (
                  <div className="px-4 pb-3 flex items-center justify-between gap-2 text-xs">
                    <span className="text-[11px] text-[#4B5563]">
                      Camera centred on cluster
                    </span>
                    <Link
                      href={`/cases/${cluster.cluster_id}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:text-[#1E40AF]"
                    >
                      Open Case
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Pagination Footer */}
      <div className="px-4 py-3 border-t border-[#DDE2DA] bg-[#F6F7F4]/80 flex items-center justify-between gap-2 shrink-0">
        <div className="text-[11px] text-[#4B5563] tabular-nums">
          <span className="font-semibold text-[#111827]">
            Page {safePage} of {totalPages}
          </span>
          <span className="text-[#64748B] ml-1.5">
            ({rangeStart}–{rangeEnd} of {nf.format(clusters.length)})
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, safePage - 1))}
            disabled={safePage <= 1 || isLoading}
            aria-label="Previous cluster page"
            className="inline-flex items-center gap-1 rounded-lg border border-[#DDE2DA] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#F6F7F4] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Previous
          </button>

          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
            disabled={safePage >= totalPages || isLoading}
            aria-label="Next cluster page"
            className="inline-flex items-center gap-1 rounded-lg border border-[#DDE2DA] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#F6F7F4] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
