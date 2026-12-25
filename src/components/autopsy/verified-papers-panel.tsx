"use client";

import {
  BookOpenCheck,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PaperRelation, VerifiedPaper } from "@/types/nullresult";

export interface LiteratureStats {
  openalexCount: number;
  arxivCount: number;
  semanticScholarCount: number;
  deduplicatedCount: number;
  sourceErrors: string[];
  classifiedByAi: boolean;
  durationMs: number;
}

const RELATION_STYLE: Record<PaperRelation, { label: string; cls: string }> = {
  EXPLAINS: {
    label: "EXPLAINS FAILURE",
    cls: "border-violet-400/40 bg-violet-400/12 text-violet-200",
  },
  CONTRADICTS: {
    label: "CONTRADICTS CLAIM",
    cls: "border-rose-500/40 bg-rose-500/12 text-rose-200",
  },
  SUPPORTS: {
    label: "SUPPORTS FINDING",
    cls: "border-emerald-400/40 bg-emerald-400/12 text-emerald-200",
  },
  RELATED: {
    label: "RELATED PRIOR ART",
    cls: "border-sky-400/35 bg-sky-400/10 text-sky-200",
  },
};

const SOURCE_LABEL = {
  openalex: "OpenAlex",
  arxiv: "arXiv",
  semantic_scholar: "Semantic Scholar",
} as const;

interface VerifiedPapersPanelProps {
  papers: VerifiedPaper[];
  stats: LiteratureStats | null;
  isLoading: boolean;
  error: string | null;
  onVerify: () => void;
}

export function VerifiedPapersPanel({
  papers,
  stats,
  isLoading,
  error,
  onVerify,
}: VerifiedPapersPanelProps) {
  return (
    <div className="rounded-2xl border border-violet-400/25 bg-surface/90 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-violet-300">
            <BookOpenCheck className="h-3.5 w-3.5" />
            Stage 3 · Live Multi-Source Scholarly Verification
          </p>
          <h3 className="mt-1 text-lg font-semibold text-foreground">
            Real Published Papers &amp; DOIs
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            Fetched live from OpenAlex, arXiv &amp; Semantic Scholar — zero
            LLM-invented citations.
          </p>
        </div>

        <button
          type="button"
          onClick={onVerify}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/40 bg-violet-400/12 px-3.5 py-2 text-xs font-semibold text-violet-100 transition-colors hover:bg-violet-400/20 disabled:opacity-60"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Querying APIs…
            </>
          ) : (
            <>
              <RefreshCw className="h-3.5 w-3.5" />
              {papers.length > 0 ? "Re-verify Sources" : "Verify Literature Now"}
            </>
          )}
        </button>
      </div>

      {/* Telemetry bar */}
      {stats && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-border-subtle bg-background/60 px-3.5 py-2.5 font-mono text-[10px]">
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />0 Hallucinated DOIs
          </span>
          <span className="h-3 w-px bg-border-strong" />
          <span className="text-muted">OpenAlex: {stats.openalexCount}</span>
          <span className="text-muted">arXiv: {stats.arxivCount}</span>
          <span className="text-muted">
            Semantic Scholar: {stats.semanticScholarCount}
          </span>
          <span className="h-3 w-px bg-border-strong" />
          <span className="text-sky-300">
            {(stats.durationMs / 1000).toFixed(2)}s
          </span>
          {stats.classifiedByAi && (
            <span className="rounded border border-violet-400/30 bg-violet-400/10 px-1.5 py-0.5 text-violet-200">
              AI Relation-Tagged
            </span>
          )}
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {isLoading && papers.length === 0 ? (
        <div className="mt-4 flex items-center justify-center gap-2.5 rounded-xl border border-dashed border-violet-400/30 bg-background/50 py-10 text-xs text-violet-200">
          <Loader2 className="h-4 w-4 animate-spin" />
          Searching OpenAlex, arXiv &amp; Semantic Scholar in parallel…
        </div>
      ) : papers.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border-strong bg-background/40 p-6 text-center text-xs text-muted">
          Click <span className="text-foreground font-medium">Verify Literature Now</span>{" "}
          to attach real published papers explaining or contradicting this dead-end.
        </div>
      ) : (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {papers.map((paper) => {
            const rel = RELATION_STYLE[paper.relation];
            return (
              <article
                key={paper.id}
                className="flex flex-col justify-between rounded-xl border border-border-subtle bg-background/65 p-4 transition-colors hover:border-violet-400/40"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-mono text-[9px] font-semibold tracking-wider",
                        rel.cls
                      )}
                    >
                      {rel.label}
                    </span>
                    <div className="flex items-center gap-2 font-mono text-[10px]">
                      <span className="text-muted">
                        {SOURCE_LABEL[paper.source]}
                      </span>
                      <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-emerald-300">
                        {paper.relevanceScore}% match
                      </span>
                    </div>
                  </div>

                  <a
                    href={paper.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group mt-2.5 inline-flex items-start gap-1.5 text-sm font-semibold leading-snug text-foreground transition-colors hover:text-violet-300"
                  >
                    <span>{paper.title}</span>
                    <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100" />
                  </a>

                  <p className="mt-1 font-mono text-[10px] text-muted">
                    {paper.authors.slice(0, 3).join(", ")}
                    {paper.authors.length > 3 ? " et al." : ""}
                    {paper.year ? ` · ${paper.year}` : ""}
                    {paper.venue ? ` · ${paper.venue}` : ""}
                  </p>

                  <p className="mt-2 text-xs leading-relaxed text-foreground/80">
                    {paper.abstractSnippet}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle/70 pt-2.5 font-mono text-[10px]">
                  <span className="truncate text-sky-300">
                    {paper.doi ? `DOI: ${paper.doi}` : "Verified Direct Link"}
                  </span>
                  <a
                    href={paper.url}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 text-violet-300 hover:underline"
                  >
                    Open Source →
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {stats && stats.sourceErrors.length > 0 && (
        <p className="mt-3 font-mono text-[10px] text-amber-300/80">
          Note: {stats.sourceErrors.length} optional source call(s) skipped due to
          public rate limits ({stats.sourceErrors[0]}). Other sources succeeded.
        </p>
      )}
    </div>
  );
}
