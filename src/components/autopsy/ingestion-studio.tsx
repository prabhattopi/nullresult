"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileCode2,
  FileText,
  Fingerprint,
  Gauge,
  Loader2,
  Package,
  Sparkles,
  TerminalSquare,
  Trash2,
  Upload,
} from "lucide-react";
import { AutopsyReport } from "@/components/autopsy/autopsy-report";
import type { LiteratureStats } from "@/components/autopsy/verified-papers-panel";
import { SAMPLE_ARTIFACTS, type SampleArtifact } from "@/data/sample-artifacts";
import { parseExperimentArtifact } from "@/lib/parser";
import { saveUserRecord } from "@/lib/storage/local-store";
import { cn, shortHash } from "@/lib/utils";
import type {
  NullResultRecord,
  ParsedArtifact,
  VerifiedPaper,
} from "@/types/nullresult";

interface HealthStatus {
  hasGemini: boolean;
  geminiModel: string;
  hasGroq: boolean;
  groqModel: string;
  hasAdaption: boolean;
  hasSupabase: boolean;
  hasOpenAlexEmail: boolean;
}

interface AutopsyTimings {
  geminiMs: number;
  groqMs: number;
  totalMs: number;
}

const ACCEPTED_EXTENSIONS = [".ipynb", ".log", ".txt", ".md", ".json"];

const SOURCE_BADGE = {
  ipynb: {
    label: "JUPYTER NOTEBOOK",
    icon: FileCode2,
    cls: "border-sky-400/35 bg-sky-400/12 text-sky-300",
  },
  log: {
    label: "TRACEBACK / LOG",
    icon: TerminalSquare,
    cls: "border-rose-500/35 bg-rose-500/12 text-rose-300",
  },
  notes: {
    label: "RAW LAB NOTES",
    icon: FileText,
    cls: "border-amber-400/35 bg-amber-400/12 text-amber-300",
  },
} as const;

export function IngestionStudio() {
  const [rawInput, setRawInput] = useState<string>(SAMPLE_ARTIFACTS[0].content);
  const [fileName, setFileName] = useState<string | null>(
    SAMPLE_ARTIFACTS[0].fileName
  );
  const [activeSampleId, setActiveSampleId] = useState<string | null>(
    SAMPLE_ARTIFACTS[0].id
  );
  const [parsed, setParsed] = useState<ParsedArtifact | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [authorName, setAuthorName] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [runStage, setRunStage] = useState<string>("");
  const [runError, setRunError] = useState<string | null>(null);
  const [record, setRecord] = useState<NullResultRecord | null>(null);
  const [timings, setTimings] = useState<AutopsyTimings | null>(null);
  const [paperStats, setPaperStats] = useState<LiteratureStats | null>(null);
  const [isVerifyingPapers, setIsVerifyingPapers] = useState(false);
  const [paperError, setPaperError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Check configured server integrations safely (booleans only, zero secrets)
  useEffect(() => {
    void fetch("/api/health")
      .then((res) => res.json())
      .then((data: { ok?: boolean; integrations?: HealthStatus }) => {
        if (data.ok && data.integrations) setHealth(data.integrations);
      })
      .catch(() => {
        // Ignore silent status check failures
      });
  }, []);

  // Re-parse deterministically whenever rawInput or fileName changes (debounced)
  useEffect(() => {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      const clearTimer = window.setTimeout(() => setParsed(null), 0);
      return () => window.clearTimeout(clearTimer);
    }

    const timer = window.setTimeout(() => {
      void parseExperimentArtifact(rawInput, fileName).then(setParsed);
    }, 150);

    return () => window.clearTimeout(timer);
  }, [rawInput, fileName]);

  const handleLoadSample = useCallback((sample: SampleArtifact) => {
    setUploadError(null);
    setActiveSampleId(sample.id);
    setFileName(sample.fileName);
    setRawInput(sample.content);
  }, []);

  const handleDownloadSample = useCallback((sample: SampleArtifact) => {
    const blob = new Blob([sample.content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = sample.fileName;
    link.click();
    URL.revokeObjectURL(url);
  }, []);

  const processFile = useCallback(async (file: File) => {
    setUploadError(null);
    const lower = file.name.toLowerCase();
    const isAllowed = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));

    if (!isAllowed) {
      setUploadError(
        `Unsupported file type. Upload one of: ${ACCEPTED_EXTENSIONS.join(", ")}`
      );
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError("File exceeds the 5 MB ingestion limit.");
      return;
    }

    const text = await file.text();
    setActiveSampleId(null);
    setFileName(file.name);
    setRawInput(text);
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsDragging(false);
      const file = event.dataTransfer.files?.[0];
      if (file) void processFile(file);
    },
    [processFile]
  );

  const handleCopyHash = useCallback(async () => {
    if (!parsed?.sha256) return;
    await navigator.clipboard.writeText(parsed.sha256);
    setCopiedHash(true);
    window.setTimeout(() => setCopiedHash(false), 1800);
  }, [parsed]);

  const runLiteratureVerification = useCallback(
    async (targetRecord: NullResultRecord) => {
      setIsVerifyingPapers(true);
      setPaperError(null);
      try {
        const res = await fetch("/api/verify-papers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            queries: targetRecord.searchQueries,
            title: targetRecord.title,
            hypothesis: targetRecord.hypothesis,
            rootCause: targetRecord.rootCause,
            tags: targetRecord.tags,
          }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          error?: string;
          papers?: VerifiedPaper[];
          stats?: LiteratureStats;
        };
        if (!res.ok || !data.ok || !data.papers) {
          throw new Error(data.error || "Failed to verify papers.");
        }
        setRecord((prev) => {
          if (!prev || prev.id !== targetRecord.id) return prev;
          const updated = { ...prev, papers: data.papers ?? [] };
          saveUserRecord(updated);
          return updated;
        });
        setPaperStats(data.stats ?? null);
      } catch (err) {
        setPaperError(
          err instanceof Error
            ? err.message
            : "Could not reach scholarly verification APIs."
        );
      } finally {
        setIsVerifyingPapers(false);
      }
    },
    []
  );

  const handleClear = useCallback(() => {
    setRawInput("");
    setFileName(null);
    setActiveSampleId(null);
    setUploadError(null);
    setRunError(null);
    setRecord(null);
    setTimings(null);
    setPaperStats(null);
    setPaperError(null);
    setParsed(null);
  }, []);

  const handleRunAutopsy = useCallback(async () => {
    if (!rawInput.trim() || rawInput.trim().length < 30) {
      setRunError("Please paste or load at least 30 characters of experiment logs.");
      return;
    }

    setIsRunning(true);
    setRunError(null);
    setRunStage("Stage 1/2: Gemini extracting failure anatomy…");

    const stageTimer = window.setTimeout(() => {
      setRunStage("Stage 2/2: Groq Reviewer #2 auditing for bugs & leakage…");
    }, 2400);

    try {
      const response = await fetch("/api/autopsy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawInput,
          fileName,
          authorName: authorName.trim() || undefined,
        }),
      });

      const payload = (await response.json()) as {
        ok: boolean;
        error?: string;
        record?: NullResultRecord;
        timings?: AutopsyTimings;
      };

      if (!response.ok || !payload.ok || !payload.record) {
        throw new Error(payload.error || "Autopsy engine returned an error.");
      }

      setRecord(payload.record);
      saveUserRecord(payload.record);
      setTimings(payload.timings ?? null);
      setPaperStats(null);
      setPaperError(null);
      window.setTimeout(() => {
        document
          .getElementById("autopsy-report")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
      // Automatically trigger Stage 3 live scholarly verification (OpenAlex + arXiv + S2)
      void runLiteratureVerification(payload.record);
    } catch (error) {
      setRunError(
        error instanceof Error ? error.message : "Failed to run AI autopsy."
      );
    } finally {
      window.clearTimeout(stageTimer);
      setIsRunning(false);
      setRunStage("");
    }
  }, [rawInput, fileName, authorName, runLiteratureVerification]);

  const badge = parsed ? SOURCE_BADGE[parsed.sourceType] : null;
  const BadgeIcon = badge?.icon ?? FileText;

  return (
    <div className="space-y-6">
      {/* Live Integration Health Strip */}
      {health && (
        <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface/75 px-4 py-2.5 font-mono text-[11px]">
          <span className="text-muted">LIVE BACKEND STATUS</span>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { label: `Gemini (${health.geminiModel})`, ok: health.hasGemini },
              { label: `Groq (${health.groqModel})`, ok: health.hasGroq },
              { label: "Adaption Labs", ok: health.hasAdaption },
              { label: "Supabase", ok: health.hasSupabase },
              { label: "OpenAlex Pool", ok: health.hasOpenAlexEmail },
            ].map((item) => (
              <span
                key={item.label}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5",
                  item.ok
                    ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                    : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    item.ok ? "bg-emerald-400" : "bg-rose-400"
                  )}
                />
                {item.label}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Sample presets strip */}
      <section className="rounded-2xl border border-border-subtle bg-surface/80 p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-sky-300">
              1-Click Forensic Samples
            </p>
            <p className="text-xs text-muted">
              Load a realistic failed experiment — or download the `.ipynb` file to
              test real drag-and-drop upload.
            </p>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {SAMPLE_ARTIFACTS.map((sample) => {
            const isSelected = activeSampleId === sample.id;
            return (
              <div
                key={sample.id}
                className={cn(
                  "flex flex-col justify-between rounded-xl border p-3.5 transition-all",
                  isSelected
                    ? "border-rose-500/45 bg-rose-500/8"
                    : "border-border-subtle bg-background/60 hover:border-border-strong"
                )}
              >
                <button
                  type="button"
                  onClick={() => handleLoadSample(sample)}
                  className="text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                      {sample.domain}
                    </span>
                    {isSelected && (
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                    )}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {sample.label}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {sample.description}
                  </p>
                </button>

                <div className="mt-3 flex items-center justify-between border-t border-border-subtle/70 pt-2.5">
                  <span className="truncate font-mono text-[10px] text-muted">
                    {sample.fileName}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDownloadSample(sample)}
                    title={`Download ${sample.fileName}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border-subtle bg-surface px-2 py-1 font-mono text-[10px] text-muted transition-colors hover:border-border-strong hover:text-foreground"
                  >
                    <Download className="h-3 w-3" />
                    Save
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main split workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT: Upload + Editor */}
        <section className="space-y-4 lg:col-span-7">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={cn(
              "rounded-2xl border bg-surface/90 p-4 transition-all",
              isDragging
                ? "border-rose-400 bg-rose-500/8 ring-2 ring-rose-500/25"
                : "border-border-strong/70"
            )}
          >
            {/* Editor toolbar */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_EXTENSIONS.join(",")}
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void processFile(file);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface-elevated px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-rose-400/50 hover:text-rose-200"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload File
                </button>
                <span className="font-mono text-[11px] text-muted">
                  .ipynb · .log · .txt · .md (max 5 MB)
                </span>
              </div>

              <button
                type="button"
                onClick={handleClear}
                disabled={!rawInput}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-muted transition-colors hover:bg-surface-elevated hover:text-rose-300 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>

            {uploadError && (
              <div className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/12 px-3 py-2 text-xs text-rose-200">
                {uploadError}
              </div>
            )}

            {fileName && (
              <div className="mb-2 flex items-center gap-2 font-mono text-[11px] text-sky-300">
                <FileCode2 className="h-3.5 w-3.5" />
                <span>Loaded: {fileName}</span>
              </div>
            )}

            <textarea
              value={rawInput}
              onChange={(e) => {
                setRawInput(e.target.value);
                setActiveSampleId(null);
              }}
              spellCheck={false}
              placeholder="Paste a failed Jupyter notebook JSON (.ipynb), Python traceback log, or raw experiment notes here — or drag & drop a file above..."
              className="h-[430px] w-full resize-y rounded-xl border border-border-subtle bg-background/80 p-4 font-mono text-xs leading-relaxed text-foreground/95 placeholder:text-muted/60 focus:border-rose-400/60 focus:outline-none focus:ring-1 focus:ring-rose-500/30"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
              <span>
                Drag &amp; drop supported directly onto this panel. Runs 100% locally
                in your browser before AI autopsy.
              </span>
              <span className="font-mono">
                {rawInput.length.toLocaleString()} chars
              </span>
            </div>
          </div>
        </section>

        {/* RIGHT: Live Forensic Pre-Parser Panel */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-border-subtle bg-surface/90 p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                Live Forensic Pre-Parser
              </p>
              {badge && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider",
                    badge.cls
                  )}
                >
                  <BadgeIcon className="h-3 w-3" />
                  {badge.label}
                </span>
              )}
            </div>

            {!parsed ? (
              <div className="mt-6 rounded-xl border border-dashed border-border-strong bg-background/50 p-8 text-center">
                <p className="text-sm font-medium text-foreground">
                  No artifact loaded yet
                </p>
                <p className="mt-1 text-xs text-muted">
                  Pick a 1-click sample above or paste a failed experiment log to
                  inspect its forensic anatomy.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {/* SHA-256 Reproducibility Fingerprint */}
                <div className="flex items-center justify-between gap-3 rounded-xl border border-sky-400/25 bg-sky-400/6 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-sky-300">
                      <Fingerprint className="h-3.5 w-3.5" />
                      SHA-256 Reproducibility Stamp
                    </p>
                    <p className="mt-0.5 truncate font-mono text-xs text-foreground">
                      {shortHash(parsed.sha256, 14)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyHash}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-sky-400/30 bg-background/70 px-2.5 py-1.5 font-mono text-[10px] text-sky-200 transition-colors hover:bg-sky-400/15"
                  >
                    {copiedHash ? (
                      <>
                        <Check className="h-3 w-3" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy Full
                      </>
                    )}
                  </button>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-border-subtle bg-background/60 p-3">
                    <p className="font-mono text-[10px] text-muted">
                      {parsed.sourceType === "ipynb" ? "CELLS" : "LINES"}
                    </p>
                    <p className="mt-0.5 font-mono text-lg font-semibold text-foreground">
                      {parsed.sourceType === "ipynb"
                        ? parsed.cellCount
                        : parsed.lineCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-rose-500/25 bg-rose-500/6 p-3">
                    <p className="font-mono text-[10px] text-rose-300">ERRORS</p>
                    <p className="mt-0.5 font-mono text-lg font-semibold text-rose-200">
                      {parsed.detectedErrors.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-amber-400/25 bg-amber-400/6 p-3">
                    <p className="font-mono text-[10px] text-amber-300">METRICS</p>
                    <p className="mt-0.5 font-mono text-lg font-semibold text-amber-200">
                      {parsed.detectedMetrics.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/6 p-3">
                    <p className="font-mono text-[10px] text-emerald-300">
                      CLEAN KB
                    </p>
                    <p className="mt-0.5 font-mono text-lg font-semibold text-emerald-200">
                      {(parsed.cleanChars / 1024).toFixed(1)}
                    </p>
                  </div>
                </div>

                {/* Warnings */}
                {parsed.warnings.length > 0 && (
                  <div className="rounded-xl border border-amber-400/30 bg-amber-400/8 p-3 text-xs text-amber-200">
                    {parsed.warnings.map((w, i) => (
                      <p key={i}>• {w}</p>
                    ))}
                  </div>
                )}

                {/* Detected Errors */}
                <div className="rounded-xl border border-border-subtle bg-background/60 p-3.5">
                  <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-rose-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Extracted Failure Signals ({parsed.detectedErrors.length})
                  </p>
                  {parsed.detectedErrors.length === 0 ? (
                    <p className="mt-2 text-xs text-muted">
                      No explicit traceback keywords detected — Phase 3 AI will still
                      inspect the full semantic notes.
                    </p>
                  ) : (
                    <ul className="mt-2 max-h-36 space-y-1.5 overflow-y-auto pr-1 font-mono text-[11px] text-rose-100/90">
                      {parsed.detectedErrors.map((err, i) => (
                        <li
                          key={i}
                          className="rounded-md border border-rose-500/20 bg-rose-500/6 px-2.5 py-1.5 leading-snug"
                        >
                          {err}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Detected Metrics */}
                <div className="rounded-xl border border-border-subtle bg-background/60 p-3.5">
                  <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-amber-300">
                    <Gauge className="h-3.5 w-3.5" />
                    Extracted Metrics ({parsed.detectedMetrics.length})
                  </p>
                  {parsed.detectedMetrics.length === 0 ? (
                    <p className="mt-2 text-xs text-muted">
                      No key=value metrics matched yet.
                    </p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {parsed.detectedMetrics.map((metric, i) => (
                        <span
                          key={i}
                          className="rounded-md border border-amber-400/25 bg-amber-400/8 px-2 py-1 font-mono text-[10px] text-amber-200"
                        >
                          {metric}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Detected Libraries */}
                <div className="rounded-xl border border-border-subtle bg-background/60 p-3.5">
                  <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-violet-300">
                    <Package className="h-3.5 w-3.5" />
                    Detected Stack / Libraries ({parsed.detectedLibraries.length})
                  </p>
                  {parsed.detectedLibraries.length === 0 ? (
                    <p className="mt-2 text-xs text-muted">
                      No common ML/science packages detected.
                    </p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {parsed.detectedLibraries.map((lib) => (
                        <span
                          key={lib}
                          className="rounded-md border border-violet-400/25 bg-violet-400/8 px-2 py-0.5 font-mono text-[10px] text-violet-200"
                        >
                          {lib}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Clean LLM-Ready Transcript Collapsible */}
                <div className="rounded-xl border border-border-subtle bg-background/60">
                  <button
                    type="button"
                    onClick={() => setShowTranscript((prev) => !prev)}
                    className="flex w-full items-center justify-between px-3.5 py-2.5 text-left font-mono text-[10px] uppercase tracking-wider text-muted hover:text-foreground"
                  >
                    <span>
                      LLM-Ready Clean Transcript ({parsed.cleanChars.toLocaleString()}{" "}
                      chars)
                    </span>
                    {showTranscript ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                  {showTranscript && (
                    <pre className="max-h-56 overflow-auto border-t border-border-subtle p-3 font-mono text-[10px] leading-relaxed text-muted whitespace-pre-wrap">
                      {parsed.cleanTranscript}
                    </pre>
                  )}
                </div>

                {/* Live Phase 3 Dual-Model Autopsy Action */}
                <div className="space-y-3 rounded-xl border border-rose-500/30 bg-rose-500/6 p-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="author-name"
                      className="font-mono text-[10px] uppercase tracking-wider text-muted"
                    >
                      Researcher Attribution (optional)
                    </label>
                    <input
                      id="author-name"
                      type="text"
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder="e.g. Prabhat Ranjan Singh"
                      className="w-full rounded-lg border border-border-subtle bg-background/80 px-3 py-2 text-xs text-foreground placeholder:text-muted/60 focus:border-rose-400/60 focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleRunAutopsy()}
                    disabled={isRunning || !parsed}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-500/20 transition-all hover:bg-rose-400 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isRunning ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Running Dual-Model Autopsy…
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Run Dual-Model AI Autopsy
                      </>
                    )}
                  </button>

                  {isRunning && runStage && (
                    <p className="text-center font-mono text-[11px] text-rose-200 animate-pulse">
                      {runStage}
                    </p>
                  )}

                  {runError && (
                    <div className="rounded-lg border border-rose-500/45 bg-rose-950/60 p-3 text-xs leading-relaxed text-rose-200">
                      <span className="font-semibold">Autopsy Error:</span>{" "}
                      {runError}
                    </div>
                  )}

                  <p className="text-[11px] leading-relaxed text-muted">
                    Calls <span className="text-foreground">Gemini</span> for failure
                    anatomy + <span className="text-foreground">Groq Reviewer #2</span>{" "}
                    for bug/leakage cross-examination (server-side, keys protected).
                  </p>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Live Autopsy Report Output */}
      {record && (
        <AutopsyReport
          record={record}
          timings={timings}
          paperStats={paperStats}
          isVerifyingPapers={isVerifyingPapers}
          paperError={paperError}
          onVerifyPapers={() => void runLiteratureVerification(record)}
        />
      )}
    </div>
  );
}
