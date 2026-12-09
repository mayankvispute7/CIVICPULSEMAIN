import { ClusterResponse } from "@/types/api";

export type ClusterRiskTier = "high" | "elevated" | "standard";

/**
 * Determine whether a failure cluster qualifies as High Risk based on
 * confidence >= 0.70 and presence of HIGH or CRITICAL severity complaints.
 */
export function isHighRiskCluster(cluster: ClusterResponse): boolean {
  const highCount = Number(cluster.severity_distribution?.HIGH || 0);
  const criticalCount = Number(cluster.severity_distribution?.CRITICAL || 0);
  return cluster.confidence >= 0.7 && (highCount > 0 || criticalCount > 0);
}

/**
 * Classify cluster risk tier for restrained UI & cartographic styling.
 */
export function getClusterRiskTier(cluster: ClusterResponse): ClusterRiskTier {
  if (isHighRiskCluster(cluster)) return "high";
  const highCount = Number(cluster.severity_distribution?.HIGH || 0);
  const criticalCount = Number(cluster.severity_distribution?.CRITICAL || 0);
  if (cluster.confidence >= 0.5 || highCount > 0 || criticalCount > 0) {
    return "elevated";
  }
  return "standard";
}

export interface SituationSummary {
  totalClusters: number;
  totalClusteredComplaints: number;
  highRiskClusters: number;
}

/**
 * Compute cluster intelligence summary metrics strictly from API cluster records.
 */
export function computeSituationSummary(
  clusters: ClusterResponse[] | undefined,
  apiTotal?: number
): SituationSummary {
  if (!clusters) {
    return {
      totalClusters: 0,
      totalClusteredComplaints: 0,
      highRiskClusters: 0,
    };
  }

  const totalClusters = typeof apiTotal === "number" ? apiTotal : clusters.length;
  const totalClusteredComplaints = clusters.reduce(
    (sum, cluster) => sum + (cluster.complaint_count || 0),
    0
  );
  const highRiskClusters = clusters.filter(isHighRiskCluster).length;

  return {
    totalClusters,
    totalClusteredComplaints,
    highRiskClusters,
  };
}
