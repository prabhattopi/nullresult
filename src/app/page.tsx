import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Fingerprint,
  GitBranch,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { APP_CONFIG, PIPELINE_STEPS, SIGNAL_LEGEND } from "@/lib/constants";

const SAMPLE_PREVIEW = {
  id: "NR-2026-0042",
  domain: "Low-Resource NLP",
  title: "LoRA Fine-Tuning (r=8) Collapses on Code-Mixed Hinglish Sarcasm",
  verdict: "TRUE DEAD-END",
  hypothesis:
    "Applying rank-8 LoRA adapters on 1.2k English-Hinglish tweets improves macro-F1 over zero-shot prompting.",
  failureBoundary:
    "Macro-F1 dropped from 0.61 → 0.43 after epoch 2; model over-predicted literal English sentiment polarity.",
  confounder:
    "Subword tokenizer fragmentation split Romanized Hindi morphemes into 4.1× more tokens than English equivalents.",
  paperTitle: "Adapting Multilingual Tokenizers for Code-Switched Social Text",
  doi: "10.48550/arXiv.2403.00000",
  pivot:
    "Freeze base embeddings, apply transliteration normalization + DoRA (r=32), or expand balanced seed data via Adaption Forge.",
  sha256: "9f3b8c2a7e…d41f",
};

const BUILD_PHASES = [
  { num: "1", label: "Scaffold & Design System", status: "Done" },
  { num: "2", label: "Schema & .ipynb Parser", status: "Done" },
  { num: "3", label: "Gemini + Groq Reviewer #2", status: "Next" },
  { num: "4", label: "OpenAlex / arXiv Live Verify", status: "Queued" },
  { num: "5", label: "React Flow Graph & Pre-Flight", status: "Queued" },
  { num: "6", label: "Anti-Paper Card & Adaption Labs", status: "Queued" },
  { num: "7", label: "Deploy & Devpost Dossier", status: "Queued" },
];

export default function HomePage() {
  return (
    <div className="relative lab-spotlight">
      {/* HERO */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-rose-300">
            <Sparkles className="h-3.5 w-3.5" />
            {APP_CONFIG.hackathon} · Negative Results Engine
          </span>

          <h1 className="mt-6 text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-6xl">
            Stop repeating experiments science already{" "}
            <span className="text-rose-400">proved fail.</span>
          </h1>

          <p className="mt-5 max-w-2xl text-pretty text-base leading-relaxed text-muted sm:text-lg">
            Journals bury negative results. Thousands of researchers burn months
            rediscovering the same dead ends.{" "}
            <span className="text-foreground font-medium">NullResult</span>{" "}
            transforms failed notebooks, tracebacks, and lab notes into{" "}
            <span className="text-foreground">
              verified, citable Dead-End Knowledge Graphs
            </span>{" "}
            backed by real OpenAlex &amp; arXiv citations.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/autopsy"
              className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-500/20 transition-all hover:bg-rose-400"
            >
              Launch Autopsy Studio
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#pipeline"
              className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface/80 px-5 py-3 text-sm font-medium text-foreground transition-colors hover:bg-surface-elevated"
            >
              How the Engine Works
            </a>
          </div>

          {/* Trust bar */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Dual-Model Reviewer #2 Critic
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BookOpenCheck className="h-3.5 w-3.5 text-violet-400" />
              Real DOIs Only (Zero Hallucinations)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Fingerprint className="h-3.5 w-3.5 text-sky-400" />
              SHA-256 Reproducibility Stamp
            </span>
          </div>
        </div>
      </section>

      {/* SAMPLE ANTI-PAPER PREVIEW CARD */}
      <section id="preview" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="overflow-hidden rounded-2xl border border-border-strong/80 bg-surface/90 shadow-2xl shadow-black/40 backdrop-blur">
          {/* Card top bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-surface-elevated/70 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-semibold text-rose-300">
                {SAMPLE_PREVIEW.id}
              </span>
              <span className="h-3.5 w-px bg-border-strong" />
              <span className="text-xs text-muted">{SAMPLE_PREVIEW.domain}</span>
              <span className="rounded-full border border-rose-500/35 bg-rose-500/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-rose-300">
                {SAMPLE_PREVIEW.verdict}
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono text-[11px] text-muted">
              <span className="rounded border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 text-amber-300">
                Illustrative Mock Preview (Live Data in Phase 2–4)
              </span>
              <Fingerprint className="h-3.5 w-3.5 text-sky-400" />
              <span>sha256:{SAMPLE_PREVIEW.sha256}</span>
            </div>
          </div>

          {/* Card body */}
          <div className="grid gap-6 p-6 lg:grid-cols-5">
            <div className="lg:col-span-3 space-y-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                  Null-Result Preprint Card
                </p>
                <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  {SAMPLE_PREVIEW.title}
                </h2>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-sky-400/20 bg-sky-400/5 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                    Hypothesis Tested
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">
                    {SAMPLE_PREVIEW.hypothesis}
                  </p>
                </div>

                <div className="rounded-xl border border-rose-500/25 bg-rose-500/6 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-rose-300">
                    Exact Failure Boundary
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">
                    {SAMPLE_PREVIEW.failureBoundary}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-400/25 bg-amber-400/6 p-4">
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Hidden Confounder Detected
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">
                  {SAMPLE_PREVIEW.confounder}
                </p>
              </div>
            </div>

            {/* Right panel: literature & pivot */}
            <div className="lg:col-span-2 flex flex-col justify-between gap-4 rounded-xl border border-border-subtle bg-background/60 p-5">
              <div className="space-y-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-violet-300">
                    Explained By Literature (Format Preview)
                  </p>
                  <p className="mt-1.5 text-sm font-medium text-foreground">
                    {SAMPLE_PREVIEW.paperTitle}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-muted">
                    DOI placeholder: {SAMPLE_PREVIEW.doi}
                  </p>
                </div>

                <div className="h-px bg-border-subtle" />

                <div>
                  <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                    <GitBranch className="h-3.5 w-3.5" />
                    Recommended Safe Pivot
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">
                    {SAMPLE_PREVIEW.pivot}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface px-3 py-2 font-mono text-[11px] text-muted">
                BibTeX · LaTeX · Adaption JSONL export unlocks in Phase 6
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PIPELINE */}
      <section id="pipeline" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="mb-8 flex flex-col gap-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-rose-300">
            Architecture
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Four steps from raw traceback to citable science
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE_STEPS.map((item) => (
            <div
              key={item.step}
              className="group rounded-2xl border border-border-subtle bg-surface/80 p-5 transition-colors hover:border-border-strong"
            >
              <span
                className={`inline-flex rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold ${item.accent}`}
              >
                STEP {item.step}
              </span>
              <h3 className="mt-4 text-base font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SIGNAL LEGEND */}
      <section id="anatomy" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="rounded-2xl border border-border-subtle bg-surface/75 p-6 sm:p-8">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-sky-300">
                Design System · Semantic Vocabulary
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
                Every node in the Dead-End Graph has one strict meaning
              </h2>
            </div>
            <span className="font-mono text-xs text-muted">
              Shared across UI &amp; React Flow
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {SIGNAL_LEGEND.map((sig) => (
              <div
                key={sig.key}
                className={`rounded-xl border bg-background/60 p-4 ${sig.borderClass}`}
              >
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${sig.colorClass}`} />
                  <span className={`text-sm font-medium ${sig.textClass}`}>
                    {sig.label}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  {sig.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BUILD ROADMAP TRACKER */}
      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="rounded-2xl border border-border-subtle bg-surface/70 p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-foreground">
              Phase-by-Phase Build Progress
            </h3>
            <span className="font-mono text-[11px] text-emerald-300">
              2 / 7 Complete
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
            {BUILD_PHASES.map((phase) => (
              <div
                key={phase.num}
                className={`rounded-xl border px-3 py-2.5 ${
                  phase.status === "Done"
                    ? "border-emerald-400/35 bg-emerald-400/10"
                    : phase.status === "Next"
                      ? "border-rose-500/35 bg-rose-500/10"
                      : "border-border-subtle bg-background/40"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-muted">P{phase.num}</span>
                  <span
                    className={
                      phase.status === "Done"
                        ? "text-emerald-300"
                        : phase.status === "Next"
                          ? "text-rose-300"
                          : "text-muted"
                    }
                  >
                    {phase.status}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-foreground/90">
                  {phase.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
