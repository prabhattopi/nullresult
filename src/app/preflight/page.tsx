import { Suspense } from "react";
import type { Metadata } from "next";
import { PreflightChecker } from "@/components/preflight/preflight-checker";

export const metadata: Metadata = {
  title: "Pre-Flight Collision Checker",
  description:
    "Check whether your planned ML or scientific experiment collides with documented dead ends before spending GPU hours.",
};

export default function PreflightPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <header className="mb-8 max-w-2xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-amber-300">
          Phase 5 · Preventive Research Radar
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Pre-Flight Collision Checker
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Before burning days of compute, describe your planned experiment.
          NullResult scans recorded dead-ends, calculates collision risk, and
          suggests quick sanity checks and safer pivots.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-border-subtle bg-surface/60 p-10 text-center font-mono text-xs text-muted">
            Loading Pre-Flight Collision Checker…
          </div>
        }
      >
        <PreflightChecker />
      </Suspense>
    </div>
  );
}
