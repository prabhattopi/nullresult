"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  EyeOff,
  Fingerprint,
  FlaskConical,
  GitBranch,
  Microscope,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sliders,
} from "lucide-react";
import {
  VerifiedPapersPanel,
  type LiteratureStats,
} from "@/components/autopsy/verified-papers-panel";
import { cn, formatAcademicDate, shortHash } from "@/lib/utils";
import { VERDICT_META, type NullResultRecord } from "@/types/nullresult";

interface AutopsyReportProps {
  record: NullResultRecord;
  timings?: {
    geminiMs: number;
    groqMs: number;
    totalMs: number;
  } | null;
  paperStats?: LiteratureStats | null;
  isVerifyingPapers?: boolean;
  paperError?: string | null;
  onVerifyPapers?: () => void;
}

function ScoreBar({
  label,
  value,
  colorClass,
}: {
  label: string;
  value: number;
  colorClass: string;
}) {
  const safeValue = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      <div className="mb-1 flex items-center justify-between font-mono text-[11px]">
        <span className="text-muted">{label}</span>
        <span className="font-semibold text-foreground">{safeValue}/100</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-background/80 ring-1 ring-border-subtle">
        <div
          className={cn("h-full rounded-full transition-all duration-700", colorClass)}
          style={{ width: `${safeValue}%` }}
        />
      </div>
    </div>
  );
}

export function AutopsyReport({
  record,
  timings,
  paperStats = null,
  isVerifyingPapers = false,
  paperError = null,
  onVerifyPapers,
}: AutopsyReportProps) {
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const verdictMeta = VERDICT_META[record.reviewer.verdict];

  const toggleCheck = (index: number) => {
    setCheckedItems((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  return (
    <section
      id="autopsy-report"
      className="overflow-hidden rounded-2xl border border-border-strong bg-surface/95 shadow-2xl shadow-black/40"
    >
      {/* Report Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-surface-elevated/80 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono text-xs font-semibold text-rose-300">
            {record.id}
          </span>
          <span className="h-3.5 w-px bg-border-strong" />
          <span className="text-xs text-muted">{record.domain}</span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider",
              verdictMeta.badgeClass
            )}
          >
            {record.reviewer.isGenuineDeadEnd ? (
              <ShieldCheck className="h-3 w-3" />
            ) : (
              <ShieldAlert className="h-3 w-3" />
            )}
            {verdictMeta.label}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-muted">
          {timings && (
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/25 bg-emerald-400/8 px-2 py-0.5 text-emerald-300">
              <Clock className="h-3 w-3" />
              {(timings.totalMs / 1000).toFixed(2)}s live
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Fingerprint className="h-3.5 w-3.5 text-sky-400" />
            {shortHash(record.sha256, 10)}
          </span>
        </div>
      </div>

      {/* Main Content */}
      <div className="space-y-6 p-5 sm:p-7">
        {/* Title + Scores */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              Dual-Model Forensic Autopsy · {formatAcademicDate(record.createdAt)} ·{" "}
              {record.authorName}
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {record.title}
            </h2>
            <p className="mt-2 text-sm text-muted">{verdictMeta.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {record.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-border-subtle bg-background/70 px-2 py-0.5 font-mono text-[10px] text-muted"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-border-subtle bg-background/60 p-4 lg:col-span-4">
            <ScoreBar
              label="Dead-End Severity"
              value={record.severityScore}
              colorClass="bg-gradient-to-r from-rose-500 to-amber-400"
            />
            <ScoreBar
              label="Experimental Rigor (Reviewer #2)"
              value={record.reviewer.rigorScore}
              colorClass="bg-gradient-to-r from-sky-400 to-emerald-400"
            />
            <div className="flex flex-col gap-1 border-t border-border-subtle pt-2.5 font-mono text-[10px] text-muted">
              <span className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1">
                  <Cpu className="h-3 w-3 text-sky-400" />
                  Extractor: {record.extractionModel}
                </span>
                {timings && <span>{timings.geminiMs}ms</span>}
              </span>
              <span className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1">
                  <Microscope className="h-3 w-3 text-rose-400" />
                  Critic: {record.reviewer.modelUsed}
                </span>
                {timings && <span>{timings.groqMs}ms</span>}
              </span>
            </div>
          </div>
        </div>

        {/* Anatomy Grid */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-sky-400/25 bg-sky-400/5 p-4">
            <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-sky-300">
              <FlaskConical className="h-3.5 w-3.5" />
              Hypothesis Tested
            </p>
            <p className="mt-2 text-sm leading-relaxed text-foreground/95">
              {record.hypothesis}
            </p>
            <p className="mt-2.5 border-t border-sky-400/15 pt-2 text-xs leading-relaxed text-muted">
              <span className="font-semibold text-sky-200">Method:</span>{" "}
              {record.methodSummary}
            </p>
          </div>

          <div className="rounded-xl border border-rose-500/25 bg-rose-500/6 p-4">
            <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-rose-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              Exact Failure Boundary
            </p>
            <p className="mt-2 text-sm leading-relaxed text-foreground/95">
              {record.failureCondition}
            </p>
            <p className="mt-2.5 border-t border-rose-500/15 pt-2 text-xs leading-relaxed text-muted">
              <span className="font-semibold text-rose-200">Root Cause:</span>{" "}
              {record.rootCause}
            </p>
          </div>

          <div className="rounded-xl border border-amber-400/25 bg-amber-400/6 p-4">
            <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-amber-300">
              <EyeOff className="h-3.5 w-3.5" />
              Hidden Confounder Detected
            </p>
            <p className="mt-2 text-sm leading-relaxed text-foreground/95">
              {record.hiddenConfounder}
            </p>
          </div>

          <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/6 p-4">
            <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-emerald-300">
              <GitBranch className="h-3.5 w-3.5" />
              Recommended Safe Pivot
            </p>
            <p className="mt-2 text-sm leading-relaxed text-foreground/95">
              {record.safePivot}
            </p>
          </div>
        </div>

        {/* Hyperparameters */}
        {record.hyperparameters.length > 0 && (
          <div className="rounded-xl border border-border-subtle bg-background/55 p-4">
            <p className="mb-2.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
              <Sliders className="h-3.5 w-3.5" />
              Captured Experimental Config
            </p>
            <div className="flex flex-wrap gap-2">
              {record.hyperparameters.map((hp, i) => (
                <span
                  key={`${hp.name}-${i}`}
                  className="rounded-lg border border-border-strong bg-surface px-2.5 py-1 font-mono text-xs"
                >
                  <span className="text-muted">{hp.name}=</span>
                  <span className="text-foreground">{hp.value}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* REVIEWER #2 ADVERSARIAL AUDIT */}
        <div className="rounded-2xl border border-violet-400/25 bg-violet-400/5 p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-violet-300">
                Stage 2 · Adversarial Peer Review (Groq Reviewer #2)
              </p>
              <h3 className="mt-1 text-lg font-semibold text-foreground">
                &ldquo;{record.reviewer.headline}&rdquo;
              </h3>
            </div>
            <span
              className={cn(
                "rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold",
                verdictMeta.badgeClass
              )}
            >
              {record.reviewer.verdict}
            </span>
          </div>

          <p className="mt-2.5 text-sm leading-relaxed text-foreground/90">
            {record.reviewer.summary}
          </p>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-rose-500/20 bg-background/60 p-3.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-rose-300">
                Red Flags ({record.reviewer.redFlags.length})
              </p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-foreground/90">
                {record.reviewer.redFlags.map((flag, i) => (
                  <li key={i}>• {flag}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-amber-400/20 bg-background/60 p-3.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
                Blind Spots ({record.reviewer.blindSpots.length})
              </p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-foreground/90">
                {record.reviewer.blindSpots.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-emerald-400/20 bg-background/60 p-3.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                Required Controls ({record.reviewer.suggestedControls.length})
              </p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-foreground/90">
                {record.reviewer.suggestedControls.map((ctrl, i) => (
                  <li key={i}>• {ctrl}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom row: Repro Checklist + Search Queries ready for Phase 4 */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-border-subtle bg-background/60 p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
              Reproducibility Checklist
            </p>
            <ul className="mt-2.5 space-y-2">
              {record.reproducibilityChecks.map((check, i) => {
                const done = Boolean(checkedItems[i]);
                return (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => toggleCheck(i)}
                      className="flex w-full items-start gap-2.5 rounded-lg p-1.5 text-left text-xs leading-relaxed transition-colors hover:bg-surface-elevated"
                    >
                      <CheckCircle2
                        className={cn(
                          "mt-0.5 h-4 w-4 shrink-0 transition-colors",
                          done ? "text-emerald-400" : "text-muted/50"
                        )}
                      />
                      <span
                        className={cn(
                          done ? "line-through text-muted" : "text-foreground/90"
                        )}
                      >
                        {check}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-xl border border-border-subtle bg-background/60 p-4">
            <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-violet-300">
              <Search className="h-3.5 w-3.5" />
              Scholarly Verification Queries (Live)
            </p>
            <p className="mt-1 text-[11px] text-muted">
              Generated directly from your failure anatomy and dispatched to
              OpenAlex, arXiv &amp; Semantic Scholar.
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {record.searchQueries.map((q, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-violet-400/25 bg-violet-400/6 px-3 py-2 font-mono text-xs text-violet-200"
                >
                  {q}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Multi-Source Verified Papers */}
        {onVerifyPapers && (
          <VerifiedPapersPanel
            papers={record.papers}
            stats={paperStats}
            isLoading={isVerifyingPapers}
            error={paperError}
            onVerify={onVerifyPapers}
          />
        )}

        {/* Quick next actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-400/25 bg-sky-400/6 px-4 py-3">
          <p className="text-xs text-muted">
            Saved locally to your Dead-End Library. Inspect its interactive graph
            or test future ideas against it.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/graph?record=${encodeURIComponent(record.id)}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-400/12 px-3 py-1.5 text-xs font-semibold text-sky-100 hover:bg-sky-400/20"
            >
              View Dead-End Graph
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/preflight"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/12 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-400/20"
            >
              Pre-Flight Check
            </Link>
            <Link
              href="/library"
              className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/40 bg-violet-400/12 px-3 py-1.5 text-xs font-semibold text-violet-100 hover:bg-violet-400/20"
            >
              Cite / Export
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
