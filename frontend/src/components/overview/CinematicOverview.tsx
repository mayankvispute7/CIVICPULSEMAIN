"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Compass,
  Database,
  Layers,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { clustersApi } from "@/services/api";
import { computeSituationSummary } from "@/lib/clusterMetrics";

const CORE_ENGINES = [
  {
    index: "01",
    title: "Connected Infrastructure",
    description:
      "Clusters spatially and temporally correlated citizen reports into coherent corridor and site failure topologies.",
    icon: Compass,
  },
  {
    index: "02",
    title: "Coordination & Intervention",
    description:
      "Evaluates cross-problem dependencies, departmental ownership, budget constraints, and ranked mitigation options.",
    icon: Layers,
  },
  {
    index: "03",
    title: "Evidence & Accountability",
    description:
      "Maintains an auditable ledger separating verified field observations from model estimates and assumptions.",
    icon: ShieldCheck,
  },
  {
    index: "04",
    title: "Decision & Learning",
    description:
      "Tracks human-approved work orders, post-repair verification, and historical recurrence across city wards.",
    icon: Sparkles,
  },
];

const PIPELINE_STAGES = [
  "Intake",
  "Validation",
  "Normalisation",
  "Duplicate Detection",
  "Geolocation",
  "Infrastructure Matching",
  "Cross-Problem Analysis",
  "Historical Checks",
  "Department Analysis",
  "Investigation",
  "Coordination",
  "Recommendation",
  "Human Approval",
  "Execution",
  "Verification",
  "Outcome Tracking",
];

const nf = new Intl.NumberFormat("en-US");

export function CinematicOverview() {
  const prefersReducedMotion = useReducedMotion();

  const { data: clustersData, isLoading } = useQuery({
    queryKey: ["clusters"],
    queryFn: () => clustersApi.getClusters(),
  });

  const summary = computeSituationSummary(clustersData?.clusters, clustersData?.total);

  const revealProps = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
      };

  return (
    <div className="flex-1 flex flex-col bg-[#F6F7F4] text-[#111827]">
      {/* Architectural Aerial Hero */}
      <section className="relative overflow-hidden border-b border-[#DDE2DA] bg-[#0F172A]">
        <div className="relative min-h-[540px] lg:min-h-[600px] flex items-center">
          <Image
            src="/images/civic-aerial-hero.jpg"
            alt="Aerial view of an urban arterial road corridor, concrete overpass bridge, stormwater drainage channel, and city neighborhoods"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />

          {/* Directional editorial scrim for high text legibility while preserving corridor clarity */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0B1220]/94 via-[#0B1220]/78 to-[#0B1220]/30"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0B1220]/85 to-transparent"
          />

          <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
            <motion.div {...revealProps} className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] uppercase text-slate-100 backdrop-blur-xs mb-6">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" aria-hidden="true" />
                Urban Infrastructure Intelligence Platform
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-bold tracking-tight text-white leading-[1.08] text-balance">
                See the network behind every municipal complaint.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
                Civic Pulse transforms fragmented citizen reports into verified spatial failure
                clusters, root-cause evidence ledgers, and coordinated intervention plans across
                municipal wards.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/situation"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1220]"
                >
                  Explore Situation Map
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/intake"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 hover:bg-white/18 px-5 py-3 text-sm font-semibold text-white backdrop-blur-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <UploadCloud className="h-4 w-4 text-slate-200" aria-hidden="true" />
                  Ingest Complaint Data
                </Link>
              </div>
            </motion.div>

            {/* Live API-Derived Operational Telemetry Strip */}
            <motion.div
              {...(prefersReducedMotion
                ? {}
                : {
                    initial: { opacity: 0, y: 10 },
                    animate: { opacity: 1, y: 0 },
                    transition: { duration: 0.45, delay: 0.12, ease: [0.22, 1, 0.36, 1] as const },
                  })}
              className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row sm:items-end justify-between gap-6"
            >
              <div className="grid grid-cols-3 gap-6 sm:gap-12">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                    Clustered Complaints
                  </div>
                  <div className="mt-1 text-2xl sm:text-3xl font-bold text-white tabular-nums">
                    {isLoading ? "…" : nf.format(summary.totalClusteredComplaints)}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                    Failure Clusters
                  </div>
                  <div className="mt-1 text-2xl sm:text-3xl font-bold text-white tabular-nums">
                    {isLoading ? "…" : nf.format(summary.totalClusters)}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                    High Risk Clusters
                  </div>
                  <div className="mt-1 text-2xl sm:text-3xl font-bold text-amber-300 tabular-nums">
                    {isLoading ? "…" : nf.format(summary.highRiskClusters)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-300">
                <Database className="h-3.5 w-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                <span>
                  Live API cluster index ·{" "}
                  <span translate="no" className="font-mono text-[11px] text-slate-200">
                    MODEL_ESTIMATION
                  </span>
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Four Core Intelligence Engines */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1D4ED8]">
              System Architecture
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] text-balance">
              Four intelligence engines built for accountable civic execution
            </h2>
          </div>
          <Link
            href="/cases"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#1E40AF] transition-colors shrink-0"
          >
            Inspect active cases
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="rounded-2xl border border-[#DDE2DA] bg-white shadow-xs divide-y lg:divide-y-0 lg:divide-x divide-[#DDE2DA] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
          {CORE_ENGINES.map((engine) => {
            const Icon = engine.icon;
            return (
              <div key={engine.index} className="p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-xs font-semibold text-[#64748B]">
                      {engine.index}
                    </span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF1EC] text-[#111827]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#111827] leading-snug">
                    {engine.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">
                    {engine.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Verified 16-Stage Processing Pipeline & Provenance */}
        <div className="mt-8 rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#EEF1EC]">
            <div>
              <h3 className="text-sm font-bold text-[#111827]">
                End-to-End Verification Pipeline
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                All 16 intelligence stages execute sequentially—provenance stays separated across{" "}
                <span translate="no" className="font-mono text-[#374151]">
                  REAL_DATA
                </span>
                ,{" "}
                <span translate="no" className="font-mono text-[#374151]">
                  MODEL_ESTIMATE
                </span>
                , and{" "}
                <span translate="no" className="font-mono text-[#374151]">
                  EVIDENCE
                </span>
                .
              </p>
            </div>
            <Link
              href="/situation"
              className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] inline-flex items-center gap-1 shrink-0"
            >
              Launch Situation Map
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <ol className="mt-4 flex flex-wrap items-center gap-y-2 gap-x-1.5 text-xs">
            {PIPELINE_STAGES.map((stage, idx) => (
              <li key={stage} className="inline-flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#DDE2DA] bg-[#F6F7F4] px-2.5 py-1 font-medium text-[#1F2937]">
                  <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  {stage}
                </span>
                {idx < PIPELINE_STAGES.length - 1 && (
                  <span aria-hidden="true" className="text-[#94A3B8]">
                    →
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
