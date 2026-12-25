"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Cloud,
  CloudUpload,
  Database,
  FileSpreadsheet,
  FileText,
  Fingerprint,
  Loader2,
  Search,
  Sparkles,
} from "lucide-react";
import { AntiPaperModal } from "@/components/library/anti-paper-modal";
import {
  generateAdaptionCsv,
  generateAdaptionJsonl,
} from "@/lib/export/anti-paper";
import { useNullResultRecords } from "@/lib/storage/use-nullresult-records";
import { cn, formatAcademicDate, shortHash } from "@/lib/utils";
import { VERDICT_META, type NullResultRecord } from "@/types/nullresult";

function downloadFile(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export function LibraryStudio() {
  const localRecords = useNullResultRecords();

  const [cloudRecords, setCloudRecords] = useState<NullResultRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("ALL");
  const [activeRecord, setActiveRecord] = useState<NullResultRecord | null>(null);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const allRecords = useMemo(() => {
    const map = new Map<string, NullResultRecord>();
    for (const r of [...localRecords, ...cloudRecords]) {
      if (!map.has(r.id)) map.set(r.id, r);
    }
    return Array.from(map.values());
  }, [localRecords, cloudRecords]);

  const domains = useMemo(
    () => ["ALL", ...Array.from(new Set(allRecords.map((r) => r.domain)))],
    [allRecords]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRecords.filter((r) => {
      if (selectedDomain !== "ALL" && r.domain !== selectedDomain) return false;
      if (!q) return true;
      return `${r.title} ${r.domain} ${r.tags.join(" ")} ${r.hypothesis} ${r.hiddenConfounder} ${r.id}`
        .toLowerCase()
        .includes(q);
    });
  }, [allRecords, searchQuery, selectedDomain]);

  const handleSyncToSupabase = async () => {
    setIsSyncing(true);
    setSyncStatus(null);
    try {
      let pushed = 0;
      let lastError = "";
      for (const rec of localRecords) {
        const res = await fetch("/api/records", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(rec),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          synced?: boolean;
          error?: string;
        };
        if (res.ok && data.synced) {
          pushed += 1;
        } else {
          lastError = data.error || "Sync failed.";
          break;
        }
      }

      if (pushed === 0 && lastError) {
        setSyncStatus(`Supabase setup needed: ${lastError}`);
      } else {
        const pull = await fetch("/api/records");
        const pullData = (await pull.json()) as {
          synced?: boolean;
          records?: NullResultRecord[];
        };
        if (pullData.synced && pullData.records) {
          setCloudRecords(pullData.records);
        }
        setSyncStatus(
          `Synced ${pushed} record(s) to Supabase Postgres (public.null_results)!`
        );
      }
    } catch (err) {
      setSyncStatus(
        err instanceof Error ? err.message : "Could not reach Supabase API."
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLoadFromSupabase = async () => {
    setIsSyncing(true);
    setSyncStatus(null);
    try {
      const res = await fetch("/api/records");
      const data = (await res.json()) as {
        synced?: boolean;
        reason?: string;
        records?: NullResultRecord[];
      };
      if (!data.synced) {
        setSyncStatus(data.reason || "Run supabase/schema.sql in SQL Editor first.");
      } else {
        setCloudRecords(data.records ?? []);
        setSyncStatus(`Loaded ${data.records?.length ?? 0} record(s) from Supabase Cloud.`);
      }
    } catch {
      setSyncStatus("Failed to load records from Supabase.");
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cloud Sync & Adaption Labs Pipeline Strip */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-emerald-400/25 bg-surface/90 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-300">
                <Database className="h-3.5 w-3.5" />
                Supabase Postgres Cloud Archive
              </p>
              <p className="mt-1 text-xs text-muted">
                Push local + seeded records into `public.null_results`.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleLoadFromSupabase()}
                disabled={isSyncing}
                className="inline-flex items-center gap-1 rounded-lg border border-border-strong bg-background px-2.5 py-1.5 text-xs text-foreground hover:border-emerald-400/40 disabled:opacity-50"
              >
                <Cloud className="h-3.5 w-3.5" />
                Pull
              </button>
              <button
                type="button"
                onClick={() => void handleSyncToSupabase()}
                disabled={isSyncing}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-400/12 px-3 py-1.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-400/20 disabled:opacity-50"
              >
                {isSyncing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CloudUpload className="h-3.5 w-3.5" />
                )}
                Sync {localRecords.length}
              </button>
            </div>
          </div>
          {syncStatus && (
            <p className="mt-2.5 rounded-lg border border-border-subtle bg-background/70 px-3 py-2 font-mono text-[11px] text-emerald-200">
              {syncStatus}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-violet-400/25 bg-surface/90 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-violet-300">
                <Sparkles className="h-3.5 w-3.5" />
                Adaption Labs Dataset Forge
              </p>
              <p className="mt-1 text-xs text-muted">
                Export structured training data for{" "}
                <code className="text-violet-200">scripts/adaption_forge.py</code>.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    generateAdaptionCsv(allRecords),
                    "nullresult_adaption_dataset.csv",
                    "text/csv;charset=utf-8"
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-violet-400/40 bg-violet-400/12 px-3 py-1.5 text-xs font-semibold text-violet-100 hover:bg-violet-400/20"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Adaption CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    generateAdaptionJsonl(allRecords),
                    "nullresult_dataset.jsonl",
                    "application/x-ndjson"
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-border-strong bg-background px-2.5 py-1.5 text-xs text-foreground hover:border-violet-400/40"
              >
                <FileText className="h-3.5 w-3.5" />
                JSONL
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Search + Domain Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search dead-ends, confounders, tags, or ID…"
            className="w-full rounded-xl border border-border-subtle bg-surface/90 py-2.5 pl-9 pr-3 text-xs text-foreground placeholder:text-muted/60 focus:border-rose-400/60 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {domains.map((dom) => (
            <button
              key={dom}
              type="button"
              onClick={() => setSelectedDomain(dom)}
              className={cn(
                "rounded-lg border px-2.5 py-1.5 font-mono text-[10px] transition-colors",
                selectedDomain === dom
                  ? "border-rose-500/45 bg-rose-500/15 text-rose-100"
                  : "border-border-subtle bg-surface/60 text-muted hover:text-foreground"
              )}
            >
              {dom}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((rec) => {
          const verdict = VERDICT_META[rec.reviewer.verdict];
          return (
            <article
              key={rec.id}
              className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface/90 p-5 transition-all hover:border-border-strong"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-rose-300">{rec.id}</span>
                    <span className="text-muted">{rec.domain}</span>
                  </div>
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 font-semibold",
                      verdict.badgeClass
                    )}
                  >
                    {verdict.label}
                  </span>
                </div>

                <h3 className="mt-2.5 text-base font-semibold leading-snug text-foreground">
                  {rec.title}
                </h3>

                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
                  {rec.failureCondition}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px]">
                  <span className="rounded border border-rose-500/25 bg-rose-500/8 px-2 py-0.5 text-rose-300">
                    Severity {rec.severityScore}
                  </span>
                  <span className="rounded border border-sky-400/25 bg-sky-400/8 px-2 py-0.5 text-sky-300">
                    Rigor {rec.reviewer.rigorScore}
                  </span>
                  <span className="rounded border border-violet-400/25 bg-violet-400/8 px-2 py-0.5 text-violet-300">
                    {rec.papers.length} Verified Ref(s)
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-muted">
                  <Fingerprint className="h-3 w-3 text-sky-400" />
                  {shortHash(rec.sha256, 8)} · {formatAcademicDate(rec.createdAt)}
                </span>
                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/graph?record=${encodeURIComponent(rec.id)}`}
                    className="rounded-lg border border-sky-400/35 bg-sky-400/10 px-2.5 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-400/20"
                  >
                    Graph
                  </Link>
                  <button
                    type="button"
                    onClick={() => setActiveRecord(rec)}
                    className="rounded-lg border border-rose-500/40 bg-rose-500/12 px-3 py-1.5 text-xs font-semibold text-rose-100 hover:bg-rose-500/25"
                  >
                    Open Anti-Paper
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {activeRecord && (
        <AntiPaperModal
          record={activeRecord}
          onClose={() => setActiveRecord(null)}
        />
      )}
    </div>
  );
}
