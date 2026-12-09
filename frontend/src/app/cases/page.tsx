import Link from "next/link";
import { CasesList } from "@/components/cases/CasesList";
import { Compass, MapPin } from "lucide-react";

export default function CasesPage() {
  return (
    <div className="min-h-screen bg-[#F6F7F4] text-[#111827]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DDE2DA] pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Failure Investigations Registry</span>
            </div>
            <h1 className="text-2xl font-bold text-[#111827] mt-1 tracking-tight">
              Active Infrastructure Failure Cases
            </h1>
            <p className="text-sm text-[#4B5563] mt-1">
              Open a clustered failure corridor to inspect evidence, recurrence forecasts, candidate interventions, active work orders, and verified memory.
            </p>
          </div>

          <Link
            href="/situation"
            className="inline-flex items-center gap-2 rounded-xl border border-[#DDE2DA] bg-white hover:bg-[#EEF1EC] px-4 py-2 text-xs font-semibold text-[#111827] shadow-xs transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
            Return to Situation Map
          </Link>
        </div>

        <CasesList />
      </div>
    </div>
  );
}
