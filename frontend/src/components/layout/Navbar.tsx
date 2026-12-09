"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Activity, Menu, X } from "lucide-react";

const NAV_ITEMS = [
  { name: "Overview", path: "/", match: (p: string) => p === "/" },
  { name: "Intake", path: "/intake", match: (p: string) => p.startsWith("/intake") },
  { name: "Situation Map", path: "/situation", match: (p: string) => p.startsWith("/situation") },
  { name: "Failure Cases", path: "/cases", match: (p: string) => p.startsWith("/cases") },
  { name: "Execution", path: "/execution", match: (p: string) => p.startsWith("/execution") },
  { name: "Memory", path: "/memory", match: (p: string) => p.startsWith("/memory") },
];

export function Navbar() {
  const pathname = usePathname() || "/";
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#DDE2DA] bg-white/95 backdrop-blur-md">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between gap-4">
          <div className="flex items-center gap-7 min-w-0">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2.5 rounded-lg py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#111827] text-white shadow-xs">
                <Activity className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
              </span>
              <span className="flex flex-col leading-none">
                <span className="text-sm font-bold tracking-tight text-[#111827]">
                  Civic Pulse
                </span>
                <span className="text-[10px] font-medium text-[#64748B] tracking-wide hidden sm:block">
                  Infrastructure Intelligence
                </span>
              </span>
            </Link>

            <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    aria-current={active ? "page" : undefined}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                      active
                        ? "bg-[#EFF4FF] text-[#1D4ED8]"
                        : "text-[#4B5563] hover:text-[#111827] hover:bg-[#EEF1EC]"
                    }`}
                  >
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#DDE2DA] bg-[#F6F7F4] px-2.5 py-1 text-[11px] font-medium text-[#374151]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E]" aria-hidden="true" />
              Municipal Operations
            </span>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileOpen}
              className="md:hidden inline-flex items-center justify-center rounded-lg border border-[#DDE2DA] bg-white p-2 text-[#374151] hover:bg-[#F6F7F4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#DDE2DA] bg-white px-4 py-3 space-y-1"
        >
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.path}
                href={item.path}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`block px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[#EFF4FF] text-[#1D4ED8]"
                    : "text-[#374151] hover:bg-[#F6F7F4]"
                }`}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
