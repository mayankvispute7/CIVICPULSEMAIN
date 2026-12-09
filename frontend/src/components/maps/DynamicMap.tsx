"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import type { ClusterResponse } from "@/types/api";
import { ErrorBoundary } from "../common/ErrorBoundary";

interface DynamicMapProps {
  clusters: ClusterResponse[];
  isLoadingClusters: boolean;
  selectedClusterId: string | null;
  onSelectCluster: (clusterId: string | null) => void;
  resetSignal: number;
}

const MapLibreSituationMap = dynamic(() => import("./SituationMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[#EEF1EC] text-[#4B5563]">
      <Loader2 className="h-6 w-6 text-[#1D4ED8] animate-spin" aria-hidden="true" />
      <span className="ml-2.5 text-sm font-medium">Loading MapLibre Intelligence…</span>
    </div>
  ),
});

export function DynamicMap({
  clusters,
  isLoadingClusters,
  selectedClusterId,
  onSelectCluster,
  resetSignal,
}: DynamicMapProps) {
  return (
    <div className="w-full h-full relative z-0">
      <ErrorBoundary>
        <MapLibreSituationMap
          clusters={clusters}
          isLoadingClusters={isLoadingClusters}
          selectedClusterId={selectedClusterId}
          onSelectCluster={onSelectCluster}
          resetSignal={resetSignal}
        />
      </ErrorBoundary>
    </div>
  );
}
