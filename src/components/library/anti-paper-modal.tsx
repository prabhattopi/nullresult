"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Fingerprint,
  Printer,
  X,
} from "lucide-react";
import {
  generateBibtex,
  generateMarkdownCard,
} from "@/lib/export/anti-paper";
import { cn, formatAcademicDate } from "@/lib/utils";
import { VERDICT_META, type NullResultRecord } from "@/types/nullresult";

interface AntiPaperModalProps {
  record: NullResultRecord;
  onClose: () => void;
}

export function AntiPaperModal({ record, onClose }: AntiPaperModalProps) {
  const [copiedBib, setCopiedBib] = useState(false);
  const [showBibtex, setShowBibtex] = useState(false);
  const verdict = VERDICT_META[record.reviewer.verdict];
  const bibtex = generateBibtex(record);

  const handleCopyBibtex = async () => {
    await navigator.clipboard.writeText(bibtex);
    setCopiedBib(true);
    window.setTimeout(() => setCopiedBib(false), 1800);
  };

  const handleDownloadMarkdown = () => {
    const md = generateMarkdownCard(record);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${record.id.toLowerCase()}-anti-paper.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6 print:static print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border-strong bg-[#0c0f15] shadow-2xl print:max-h-none print:border-0 print:bg-white print:text-black print:shadow-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar (hidden when printing) */}
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface/95 px-5 py-3 backdrop-blur print:hidden">
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="font-semibold text-rose-300">{record.id}</span>
            <span className="text-muted">· Citable Anti-Paper Card</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBibtex((prev) => !prev)}
              className="rounded-lg border border-border-strong bg-background px-2.5 py-1.5 font-mono text-[11px] text-foreground hover:border-sky-400/50"
            >
              {showBibtex ? "Hide BibTeX" : "BibTeX"}
            </button>
            <button
              type="button"
              onClick={() => void handleCopyBibtex()}
              className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-400/12 px-2.5 py-1.5 font-mono text-[11px] text-sky-200 hover:bg-sky-400/20"
            >
              {copiedBib ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedBib ? "Copied!" : "Copy Cite"}
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-400/12 px-2.5 py-1.5 font-mono text-[11px] text-emerald-200 hover:bg-emerald-400/20"
            >
              <Download className="h-3.5 w-3.5" />
              .MD
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 font-mono text-[11px] text-rose-100 hover:bg-rose-500/25"
            >
              <Printer className="h-3.5 w-3.5" />
              PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg border border-border-subtle p-1.5 text-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Preprint Body */}
        <article className="space-y-5 p-6 sm:p-8 print:text-black">
          <div className="border-b border-border-subtle pb-5 print:border-slate-300">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              <span>NullResult Negative-Results Archive · {record.id}</span>
              <span>{formatAcademicDate(record.createdAt)}</span>
            </div>
            <h2 className="mt-2.5 text-2xl font-semibold leading-tight tracking-tight text-foreground print:text-black">
              {record.title}
            </h2>
            <p className="mt-2 text-xs text-muted">
              By <span className="text-foreground print:text-black">{record.authorName}</span>{" "}
              · Domain: {record.domain} · Extractor: {record.extractionModel} ·
              Critic: {record.reviewer.modelUsed}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[10px]">
              <span className={cn("rounded-full border px-2.5 py-0.5 font-semibold", verdict.badgeClass)}>
                {verdict.label}
              </span>
              <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-rose-300">
                Severity {record.severityScore}/100
              </span>
              <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 text-sky-300">
                Rigor {record.reviewer.rigorScore}/100
              </span>
            </div>
          </div>

          {showBibtex && (
            <pre className="overflow-x-auto rounded-xl border border-sky-400/30 bg-background p-4 font-mono text-[11px] leading-relaxed text-sky-200 print:hidden">
              {bibtex}
            </pre>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="font-mono text-[10px] uppercase tracking-wider text-sky-300 print:text-slate-700">
                1. Hypothesis Tested
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-foreground/90 print:text-black">
                {record.hypothesis}
              </p>
            </div>
            <div>
              <h3 className="font-mono text-[10px] uppercase tracking-wider text-rose-300 print:text-slate-700">
                2. Failure Boundary
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-foreground/90 print:text-black">
                {record.failureCondition}
              </p>
            </div>
            <div>
              <h3 className="font-mono text-[10px] uppercase tracking-wider text-amber-300 print:text-slate-700">
                3. Hidden Confounder
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-foreground/90 print:text-black">
                {record.hiddenConfounder}
              </p>
            </div>
            <div>
              <h3 className="font-mono text-[10px] uppercase tracking-wider text-emerald-300 print:text-slate-700">
                4. Safe Pivot
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-foreground/90 print:text-black">
                {record.safePivot}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-violet-400/25 bg-violet-400/6 p-4 print:border-slate-300 print:bg-slate-50">
            <h3 className="font-mono text-[10px] uppercase tracking-wider text-violet-300 print:text-slate-700">
              Reviewer #2 Peer Audit
            </h3>
            <p className="mt-1 text-sm font-semibold text-foreground print:text-black">
              &ldquo;{record.reviewer.headline}&rdquo;
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted print:text-slate-700">
              {record.reviewer.summary}
            </p>
          </div>

          <div>
            <h3 className="font-mono text-[10px] uppercase tracking-wider text-muted">
              Verified Literature References ({record.papers.length})
            </h3>
            <ul className="mt-2 space-y-2 text-xs">
              {record.papers.map((p) => (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-background/50 px-3 py-2 print:border-slate-300 print:bg-white"
                >
                  <div className="min-w-0 flex-1">
                    <span className="mr-1.5 font-mono text-[9px] text-violet-300 print:text-slate-600">
                      [{p.relation}]
                    </span>
                    <span className="text-foreground print:text-black">{p.title}</span>{" "}
                    <span className="text-muted">({p.year ?? "n.d."})</span>
                  </div>
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-sky-300 hover:underline print:text-blue-700"
                  >
                    {p.doi ?? "Link"}
                    <ExternalLink className="h-3 w-3 print:hidden" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-4 font-mono text-[10px] text-muted print:border-slate-300">
            <span className="inline-flex items-center gap-1.5 break-all">
              <Fingerprint className="h-3.5 w-3.5 text-sky-400" />
              SHA-256: {record.sha256}
            </span>
          </div>
        </article>
      </div>
    </div>
  );
}
