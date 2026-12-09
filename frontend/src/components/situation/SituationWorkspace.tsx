"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { clustersApi } from "@/services/api";
import { SituationHeader } from "@/components/maps/SituationHeader";
import { DynamicMap } from "@/components/maps/DynamicMap";
import {
  ClusterList,
  CLUSTER_EXPLORER_PAGE_SIZE,
} from "@/components/situation/ClusterList";

export function SituationWorkspace() {
  const { data: clustersData, isLoading } = useQuery({
    queryKey: ["clusters"],
    queryFn: () => clustersApi.getClusters(),
  });

  const clusters = useMemo(
    () => clustersData?.clusters || [],
    [clustersData?.clusters]
  );
  const totalClusters = clustersData?.total ?? clusters.length;

  const [page, setPage] = useState(1);
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);

  const handleSelectCluster = useCallback(
    (clusterId: string | null) => {
      setSelectedClusterId(clusterId);
      if (!clusterId) return;
      const idx = clusters.findIndex((c) => c.cluster_id === clusterId);
      if (idx >= 0) {
        const targetPage = Math.floor(idx / CLUSTER_EXPLORER_PAGE_SIZE) + 1;
        setPage(targetPage);
      }
    },
    [clusters]
  );

  const handleResetOverview = useCallback(() => {
    setSelectedClusterId(null);
    setResetSignal((n) => n + 1);
  }, []);

  return (
    <div className="flex-1 flex flex-col min-h-[calc(100vh-56px)] lg:h-[calc(100vh-56px)] lg:overflow-hidden bg-[#F6F7F4]">
      <SituationHeader />

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row lg:overflow-hidden">
        {/* Primary Map Workspace */}
        <div className="flex-1 h-[540px] lg:h-auto lg:self-stretch min-h-0 relative">
          <DynamicMap
            clusters={clusters}
            isLoadingClusters={isLoading}
            selectedClusterId={selectedClusterId}
            onSelectCluster={handleSelectCluster}
            resetSignal={resetSignal}
          />
        </div>

        {/* Compact Right-Side Cluster Explorer */}
        <div className="w-full lg:w-[376px] lg:h-full lg:min-h-0 shrink-0 z-10">
          <ClusterList
            clusters={clusters}
            totalClusters={totalClusters}
            isLoading={isLoading}
            page={page}
            onPageChange={setPage}
            selectedClusterId={selectedClusterId}
            onSelectCluster={handleSelectCluster}
            onResetOverview={handleResetOverview}
          />
        </div>
      </div>
    </div>
  );
}
