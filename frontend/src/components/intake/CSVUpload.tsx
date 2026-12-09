"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import {
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  FileSpreadsheet,
} from "lucide-react";
import { complaintsApi, clustersApi } from "@/services/api";
import { ClusteringResultResponse, ImportSummary } from "@/types/api";
import { ProvenanceBadge } from "@/components/cases/CasePrimitives";

export function CSVUpload() {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [stageMessage, setStageMessage] = useState<string>("");
  const [result, setResult] = useState<ImportSummary | null>(null);
  const [clusterResult, setClusterResult] = useState<ClusteringResultResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragging(true);
    } else if (e.type === "dragleave") {
      setIsDragging(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await handleUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await handleUpload(e.target.files[0]);
    }
  };

  const handleUpload = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Please upload a valid .csv dataset file.");
      return;
    }

    setIsUploading(true);
    setStageMessage("Step 1/2: Uploading & validating CSV records…");
    setError(null);
    setResult(null);
    setClusterResult(null);

    try {
      const summary = await complaintsApi.uploadCsv(file);
      setResult(summary);

      setStageMessage("Step 2/2: Clustering spatial hotspots & updating failure cases…");
      const clustering = await clustersApi.runClustering();
      setClusterResult(clustering);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to process dataset. Check backend connectivity."
      );
      setResult(null);
      setClusterResult(null);
    } finally {
      setIsUploading(false);
      setStageMessage("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const highConfClusters = clusterResult?.clusters
    ? clusterResult.clusters.filter((c) => c.confidence > 0.8).length || clusterResult.total_clusters
    : 0;

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE2DA] bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] shadow-xs">
          <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
          Municipal Dataset Ingestion
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight">
          Complaint Intake
        </h1>
        <p className="text-sm text-[#4B5563]">
          Upload a municipal complaint dataset (CSV) to normalize coordinates, detect spatial clusters, and generate failure cases.
        </p>
      </div>

      {/* Dropzone */}
      {!result && !isUploading && (
        <div
          className={`relative rounded-2xl border-2 border-dashed p-12 text-center transition-all cursor-pointer bg-white shadow-xs ${
            isDragging
              ? "border-[#1D4ED8] bg-[#EFF4FF]"
              : "border-[#C5CDC1] hover:border-[#1D4ED8] hover:bg-[#FBFCFA]"
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".csv"
            className="hidden"
          />
          <div className="mx-auto w-12 h-12 rounded-2xl border border-[#DDE2DA] bg-[#F6F7F4] flex items-center justify-center">
            <UploadCloud className="h-6 w-6 text-[#1D4ED8]" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-sm font-bold text-[#111827]">Drop municipal CSV file here</h2>
          <p className="mt-1 text-xs text-[#64748B]">or click to browse from your computer</p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#EEF1EC] bg-[#F6F7F4] px-3 py-1 text-[11px] font-mono text-[#4B5563]">
            Supported format: .CSV (UTF-8, max 50 MB)
          </div>
        </div>
      )}

      {/* Active Processing Card */}
      {isUploading && (
        <div className="rounded-2xl border border-[#DDE2DA] bg-white p-12 text-center shadow-xs space-y-3">
          <Loader2 className="mx-auto h-8 w-8 text-[#1D4ED8] animate-spin" aria-hidden="true" />
          <h2 className="text-sm font-bold tracking-wider text-[#111827] uppercase">
            Processing Dataset
          </h2>
          <p className="text-sm text-[#4B5563]">
            {stageMessage || "Analyzing spatial clusters and preparing infrastructure mapping…"}
          </p>
          <p className="text-xs text-[#64748B]">
            Automatic timeout guard active (60s per stage) — will report an error if backend is unreachable.
          </p>
        </div>
      )}

      {/* Error Card */}
      {error && (
        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 flex items-start gap-3 shadow-xs">
          <AlertCircle className="h-5 w-5 text-[#B91C1C] mt-0.5 shrink-0" aria-hidden="true" />
          <div className="space-y-2 flex-1">
            <h3 className="text-sm font-bold text-[#991B1B]">Upload / Clustering Failed</h3>
            <p className="text-xs text-[#7F1D1D] leading-relaxed">{error}</p>
            <button
              type="button"
              onClick={() => setError(null)}
              className="rounded-lg border border-[#FECACA] bg-white hover:bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#B91C1C] cursor-pointer transition-colors"
            >
              Reset &amp; Try Again
            </button>
          </div>
        </div>
      )}

      {/* Completed Result Card */}
      {result && clusterResult && !isUploading && (
        <div className="rounded-2xl border border-[#DDE2DA] bg-white p-8 shadow-xs space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 text-[#0F766E]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              <h2 className="text-lg font-bold uppercase tracking-wider">Dataset Imported</h2>
            </div>
            <div>
              <ProvenanceBadge truth="SYNTHETIC_DATA" />
            </div>
          </div>

          <div className="max-w-lg mx-auto space-y-6">
            <div className="rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-6 text-center space-y-4">
              <div>
                <span className="text-3xl font-bold text-[#111827] tabular-nums">
                  {result.total_rows}
                </span>
                <span className="ml-2 text-sm text-[#4B5563]">complaints analyzed</span>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-2 border-t border-[#DDE2DA]">
                <div>
                  <div className="text-2xl font-bold text-[#0F766E] tabular-nums">
                    {result.accepted_rows || 0}
                  </div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Accepted
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-[#B45309] tabular-nums">
                    {result.duplicate_rows || 0}
                  </div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Duplicates
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-[#B91C1C] tabular-nums">
                    {result.rejected_rows || 0}
                  </div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Rejected
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#111827] border-b border-[#EEF1EC] pb-2">
                Clustering Output Summary
              </h3>
              <ul className="space-y-2 text-sm text-[#374151]">
                <li>
                  <strong className="text-[#111827] tabular-nums">
                    {clusterResult.total_clusters}
                  </strong>{" "}
                  potential failure clusters detected
                </li>
                <li>
                  <strong className="text-[#111827] tabular-nums">
                    {clusterResult.total_complaints - clusterResult.unclustered_complaints}
                  </strong>{" "}
                  complaints grouped into recurring spatial pockets
                </li>
                <li>
                  <strong className="text-[#111827] tabular-nums">{highConfClusters}</strong>{" "}
                  clusters queued for review
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <Link
                href="/situation"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors"
              >
                View Infrastructure Situation Map
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setClusterResult(null);
                }}
                className="w-full py-2 text-xs font-semibold text-[#64748B] hover:text-[#111827] transition-colors cursor-pointer"
              >
                Upload a Different Dataset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
