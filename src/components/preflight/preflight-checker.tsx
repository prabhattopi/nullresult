"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Loader2,
  Radar,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useNullResultRecords } from "@/lib/storage/use-nullresult-records";
import { cn } from "@/lib/utils";

interface Advisory {
  riskScore: number;
  decision: "PROCEED" | "PROCEED_WITH_CAUTION" | "HIGH_COLLISION_PIVOT";
  headline: string;
  warnings: string[];
  checksBeforeRunning: string[];
  recommendedPivot: string;
  matchedIds: string[];
}

interface MatchItem {
  record: {
    id: string;
    title: string;
    domain: string;
    failureCondition: string;
    verdict: string;
    severityScore: number;
    rigorScore?: number;
  };
  lexicalScore: number;
}

const PRESET_IDEAS = [
  {
    label: "Hinglish LoRA r=8",
    text: "I plan to fine-tune Llama-3B using LoRA rank 8 with lr=2e-4 on 1,000 Romanized Hinglish tweets for sarcasm detection without changing the tokenizer.",
  },
  {
    label: "Hospital X-Ray CNN",
    text: "Planning to train DenseNet-121 on 500 mixed public chest X-ray images from two hospitals to classify pneumonia and report random 80/20 split AUROC.",
  },
  {
    label: "Fixed 512-Token Legal RAG",
    text: "Building a contract QA chatbot by splitting 50-page lease PDFs into fixed 512-token chunks with FAISS top-4 retrieval.",
  },
  {
    label: "Novel Robotics Audio Idea",
    text: "Using 10k hours of synthetic quadcopter rotor spectrogram recordings to train an acoustic anomaly classifier for propeller cracks.",
  },
];

const DECISION_STYLE = {
  HIGH_COLLISION_PIVOT: {
    label: "HIGH COLLISION — PIVOT!",
    cls: "border-rose-500/45 bg-rose-500/12 text-rose-200",
    bar: "from-amber-400 to-rose-500",
    icon: ShieldAlert,
  },
  PROCEED_WITH_CAUTION: {
    label: "PROCEED WITH CAUTION",
    cls: "border-amber-400/45 bg-amber-400/12 text-amber-200",
    bar: "from-emerald-400 to-amber-400",
    icon: AlertTriangle,
  },
  PROCEED: {
    label: "LOW COLLISION — CLEAR",
    cls: "border-emerald-400/45 bg-emerald-400/12 text-emerald-200",
    bar: "from-sky-400 to-emerald-400",
    icon: ShieldCheck,
  },
} as const;

export function PreflightChecker() {
  const searchParams = useSearchParams();
  const focusRecordId = searchParams.get("record");
  const records = useNullResultRecords();

  const initialRecordText = focusRecordId
    ? records.find((r) => r.id === focusRecordId)?.hypothesis
    : undefined;

  const [plannedIdea, setPlannedIdea] = useState(
    initialRecordText || PRESET_IDEAS[0].text
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [advisory, setAdvisory] = useState<Advisory | null>(null);
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [modelUsed, setModelUsed] = useState<string>("");

  const handleCheck = async () => {
    if (plannedIdea.trim().length < 15) {
      setError("Describe your planned experiment in at least 15 characters.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/preflight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plannedIdea,
          records: records.map((r) => ({
            id: r.id,
            title: r.title,
            domain: r.domain,
            tags: r.tags,
            hypothesis: r.hypothesis,
            failureCondition: r.failureCondition,
            hiddenConfounder: r.hiddenConfounder,
            safePivot: r.safePivot,
            verdict: r.reviewer.verdict,
            severityScore: r.severityScore,
            rigorScore: r.reviewer.rigorScore,
          })),
        }),
      });

      const data = (await response.json()) as {
        ok: boolean;
        error?: string;
        advisory?: Advisory;
        matches?: MatchItem[];
        modelUsed?: string;
      };

      if (!response.ok || !data.ok || !data.advisory) {
        throw new Error(data.error || "Pre-Flight collision check failed.");
      }

      setAdvisory(data.advisory);
      setMatches(data.matches ?? []);
      setModelUsed(data.modelUsed ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setIsLoading(false);
    }
  };

  const style = advisory ? DECISION_STYLE[advisory.decision] : null;
  const DecisionIcon = style?.icon ?? ShieldCheck;

  return (
    <div className="space-y-6">
      {/* Input Panel */}
      <section className="rounded-2xl border border-border-strong bg-surface/90 p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-amber-300">
            Describe Your Planned Experiment (Scanning {records.length} Dead-Ends)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_IDEAS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setPlannedIdea(preset.text)}
                className="rounded-lg border border-border-subtle bg-background/70 px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-amber-400/40 hover:text-foreground"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={plannedIdea}
          onChange={(e) => setPlannedIdea(e.target.value)}
          rows={4}
          placeholder="Example: I want to train a CNN on 300 mixed-hospital X-rays using a random train/test split..."
          className="w-full rounded-xl border border-border-subtle bg-background/80 p-4 text-sm leading-relaxed text-foreground placeholder:text-muted/60 focus:border-amber-400/60 focus:outline-none focus:ring-1 focus:ring-amber-400/30"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-muted">
            Checks your idea against both seeded benchmarks and every autopsy you
            ran locally.
          </span>
          <button
            type="button"
            onClick={() => void handleCheck()}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-black shadow-lg shadow-amber-500/20 transition-all hover:bg-amber-400 disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Scanning Dead-End Graph…
              </>
            ) : (
              <>
                <Radar className="h-4 w-4" />
                Run Pre-Flight Collision Check
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}
      </section>

      {/* Advisory Output */}
      {advisory && style && (
        <section className="space-y-4 rounded-2xl border border-border-strong bg-surface/95 p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold tracking-wider",
                  style.cls
                )}
              >
                <DecisionIcon className="h-3.5 w-3.5" />
                {style.label}
              </span>
              <h2 className="mt-3 text-xl font-semibold text-foreground sm:text-2xl">
                {advisory.headline}
              </h2>
              {modelUsed && (
                <p className="mt-1 font-mono text-[10px] text-muted">
                  Analyzed by {modelUsed} · Matched against {records.length} recorded
                  dead-ends
                </p>
              )}
            </div>

            <div className="w-full max-w-[220px] rounded-xl border border-border-subtle bg-background/60 p-4">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="text-muted">Collision Risk</span>
                <span className="font-semibold text-foreground">
                  {advisory.riskScore}/100
                </span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-elevated">
                <div
                  className={cn(
                    "h-full rounded-full bg-gradient-to-r transition-all duration-700",
                    style.bar
                  )}
                  style={{ width: `${Math.max(4, advisory.riskScore)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-rose-500/25 bg-rose-500/6 p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-rose-300">
                Known Failure Traps
              </p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-foreground/90">
                {advisory.warnings.map((w, i) => (
                  <li key={i}>• {w}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-amber-400/25 bg-amber-400/6 p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
                Run These Checks First (&lt;1 hr)
              </p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-foreground/90">
                {advisory.checksBeforeRunning.map((c, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/6 p-4">
              <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                <GitBranch className="h-3.5 w-3.5" />
                Recommended Safe Pivot
              </p>
              <p className="mt-2 text-xs leading-relaxed text-foreground/90">
                {advisory.recommendedPivot}
              </p>
            </div>
          </div>

          {/* Closest Matched Dead-Ends */}
          {matches.length > 0 && (
            <div className="border-t border-border-subtle pt-4">
              <p className="mb-3 font-mono text-[10px] uppercase tracking-wider text-muted">
                Closest Records in Knowledge Graph
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {matches.map((m) => {
                  const isCollision = advisory.matchedIds.includes(m.record.id);
                  return (
                    <Link
                      key={m.record.id}
                      href={`/graph?record=${encodeURIComponent(m.record.id)}`}
                      className={cn(
                        "block rounded-xl border p-3.5 transition-colors hover:border-sky-400/50",
                        isCollision
                          ? "border-rose-500/40 bg-rose-500/8"
                          : "border-border-subtle bg-background/50"
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                        <div className="flex items-center gap-1.5">
                          <span className="text-rose-300">{m.record.id}</span>
                          <span className="rounded border border-border-subtle bg-surface px-1.5 py-0.5 text-[9px] text-muted">
                            {m.record.verdict.replaceAll("_", " ")}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {typeof m.record.rigorScore === "number" && (
                            <span className="rounded border border-sky-400/25 bg-sky-400/10 px-1.5 py-0.5 text-[9px] text-sky-300">
                              Rigor {m.record.rigorScore}/100
                            </span>
                          )}
                          <span className="text-muted">
                            {m.lexicalScore}% term overlap
                          </span>
                        </div>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-foreground">
                        {m.record.title}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[11px] text-muted">
                        {m.record.failureCondition}
                      </p>
                    </Link>
                  );
                })}
              </div>

              <div className="mt-4 flex justify-end">
                <Link
                  href={`/graph?record=${encodeURIComponent(advisory.matchedIds[0] || matches[0].record.id)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-400/10 px-4 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-400/20"
                >
                  Inspect on Dead-End Knowledge Graph
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
