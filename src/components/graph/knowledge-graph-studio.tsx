"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight,
  ExternalLink,
  GitFork,
  Layers,
  ShieldAlert,
  X,
} from "lucide-react";
import { DeadEndNode } from "@/components/graph/dead-end-node";
import { SIGNAL_LEGEND } from "@/lib/constants";
import {
  buildGlobalKnowledgeGraph,
  buildSingleRecordGraph,
  type DeadEndFlowNode,
  type DeadEndNodeData,
} from "@/lib/graph/build-graph";
import { useNullResultRecords } from "@/lib/storage/use-nullresult-records";
import { cn } from "@/lib/utils";

const nodeTypes: NodeTypes = {
  deadEndNode: DeadEndNode,
};

export function KnowledgeGraphStudio() {
  const searchParams = useSearchParams();
  const requestedRecordId = searchParams.get("record");

  const records = useNullResultRecords();
  const [mode, setMode] = useState<"global" | "single">("single");
  const [selectedRecordId, setSelectedRecordId] = useState<string>("");
  const [selectedNode, setSelectedNode] = useState<DeadEndNodeData | null>(null);

  // Priority: 1. user dropdown choice -> 2. ?record= URL param -> 3. latest live record -> 4. first record
  const resolvedId =
    (selectedRecordId && records.some((r) => r.id === selectedRecordId)
      ? selectedRecordId
      : null) ||
    (requestedRecordId && records.some((r) => r.id === requestedRecordId)
      ? requestedRecordId
      : null) ||
    records.find((r) => !r.isSeeded)?.id ||
    records[0].id;

  const activeRecord = records.find((r) => r.id === resolvedId) ?? records[0];

  const { nodes, edges } = useMemo(() => {
    if (mode === "global") return buildGlobalKnowledgeGraph(records);
    return buildSingleRecordGraph(activeRecord);
  }, [mode, records, activeRecord]);

  const totalPapers = useMemo(
    () => records.reduce((sum, r) => sum + r.papers.length, 0),
    [records]
  );

  const liveCount = useMemo(
    () => records.filter((r) => !r.isSeeded).length,
    [records]
  );

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface/90 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMode("single");
              setSelectedNode(null);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all",
              mode === "single"
                ? "border-rose-500/50 bg-rose-500/15 text-rose-100"
                : "border-border-subtle bg-background/60 text-muted hover:text-foreground"
            )}
          >
            <GitFork className="h-3.5 w-3.5" />
            Single Experiment
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("global");
              setSelectedNode(null);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all",
              mode === "global"
                ? "border-sky-400/50 bg-sky-400/15 text-sky-100"
                : "border-border-subtle bg-background/60 text-muted hover:text-foreground"
            )}
          >
            <Layers className="h-3.5 w-3.5" />
            Global Dead-End Map ({records.length})
          </button>

          {mode === "single" && (
            <select
              value={activeRecord.id}
              onChange={(e) => {
                setSelectedRecordId(e.target.value);
                setSelectedNode(null);
              }}
              aria-label="Select experiment record"
              className="max-w-[340px] rounded-xl border border-border-strong bg-background/80 px-3 py-2 text-xs text-foreground focus:border-rose-400/60 focus:outline-none"
            >
              {records.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.isSeeded ? "[Seed]" : "[Live]"} {r.id} ({r.papers.length} refs) ·{" "}
                  {r.title.slice(0, 36)}…
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-muted">
          <span className="rounded-md border border-border-subtle bg-background/60 px-2 py-1">
            {records.length} Dead-Ends
            {liveCount > 0 ? ` (${liveCount} Live)` : ""}
          </span>
          <span className="rounded-md border border-border-subtle bg-background/60 px-2 py-1">
            {totalPapers} Verified Citations
          </span>
          <Link
            href={`/preflight?record=${encodeURIComponent(activeRecord.id)}`}
            className="inline-flex items-center gap-1 rounded-md border border-emerald-400/35 bg-emerald-400/10 px-2.5 py-1 text-emerald-200 hover:bg-emerald-400/20"
          >
            <ShieldAlert className="h-3 w-3" />
            Test Idea
          </Link>
        </div>
      </div>

      {/* Active record summary pill when in Single mode */}
      {mode === "single" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-background/50 px-4 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold",
                activeRecord.isSeeded
                  ? "border-border-strong bg-surface text-muted"
                  : "border-emerald-400/40 bg-emerald-400/12 text-emerald-300"
              )}
            >
              {activeRecord.isSeeded ? "SEEDED BENCHMARK" : "LIVE AUTOPSY RECORD"}
            </span>
            <span className="font-mono text-rose-300">{activeRecord.id}</span>
            <span className="text-foreground font-medium">{activeRecord.title}</span>
          </div>
          <span className="font-mono text-[10px] text-violet-300">
            Showing {Math.min(activeRecord.papers.length, 6)} of{" "}
            {activeRecord.papers.length} verified paper(s)
          </span>
        </div>
      )}

      {/* Legend strip */}
      <div className="flex flex-wrap items-center gap-4 px-1 font-mono text-[10px] text-muted">
        {SIGNAL_LEGEND.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className={cn("h-2 w-2 rounded-full", s.colorClass)} />
            {s.label}
          </span>
        ))}
        <span className="ml-auto hidden sm:inline">
          Click any node to inspect evidence · Scroll to zoom · Drag to pan
        </span>
      </div>

      {/* Canvas + Inspector */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div
          className={cn(
            "relative h-[600px] overflow-hidden rounded-2xl border border-border-strong bg-[#07090d]",
            selectedNode ? "lg:col-span-8" : "lg:col-span-12"
          )}
        >
          <ReactFlow
            key={`${mode}-${mode === "single" ? `${activeRecord.id}-${activeRecord.papers.length}` : `${records.length}-${totalPapers}`}`}
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.16 }}
            className="dark"
            onNodeClick={(_, node) => {
              const flowNode = node as DeadEndFlowNode;
              setSelectedNode(flowNode.data);
            }}
            onPaneClick={() => setSelectedNode(null)}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={22}
              size={1.2}
              color="#1e293b"
            />
            <Controls className="!border-border-strong !bg-surface" />
            <MiniMap
              className="!border !border-border-strong !bg-surface/90"
              maskColor="rgba(8, 9, 12, 0.72)"
              nodeColor={(n) => {
                const kind = (n.data as DeadEndNodeData | undefined)?.kind;
                if (kind === "hypothesis") return "#38bdf8";
                if (kind === "failure") return "#f43f5e";
                if (kind === "confounder") return "#f59e0b";
                if (kind === "paper") return "#a78bfa";
                return "#34d399";
              }}
            />
          </ReactFlow>
        </div>

        {/* Slide-in Evidence Inspector */}
        {selectedNode && (
          <aside className="flex flex-col justify-between rounded-2xl border border-border-strong bg-surface/95 p-5 lg:col-span-4">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-rose-300">
                    {selectedNode.eyebrow}
                  </p>
                  <h3 className="mt-1 text-base font-semibold leading-snug text-foreground">
                    {selectedNode.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNode(null)}
                  className="rounded-lg border border-border-subtle p-1 text-muted hover:text-foreground"
                  aria-label="Close inspector"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {selectedNode.badge && (
                <span className="inline-flex rounded-full border border-border-strong bg-background/70 px-2.5 py-0.5 font-mono text-[10px] text-foreground">
                  {selectedNode.badge}
                </span>
              )}

              <div className="rounded-xl border border-border-subtle bg-background/60 p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Evidence Detail
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-foreground/95">
                  {selectedNode.body}
                </p>
              </div>

              {selectedNode.meta && (
                <div className="rounded-xl border border-border-subtle bg-background/40 p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Provenance / Metadata
                  </p>
                  <p className="mt-1 break-words font-mono text-[11px] leading-relaxed text-sky-300">
                    {selectedNode.meta}
                  </p>
                </div>
              )}

              {selectedNode.url && (
                <a
                  href={selectedNode.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-violet-400/40 bg-violet-400/12 px-4 py-2.5 text-xs font-semibold text-violet-100 hover:bg-violet-400/20"
                >
                  Open Verified Published Paper
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            <div className="mt-6 flex flex-col gap-2 border-t border-border-subtle pt-4">
              <p className="text-[11px] text-muted">
                Record:{" "}
                <span className="font-mono text-foreground">
                  {selectedNode.recordId}
                </span>
              </p>
              <Link
                href={`/preflight?record=${encodeURIComponent(selectedNode.recordId)}`}
                className="inline-flex items-center justify-between rounded-xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-2 text-xs font-medium text-amber-100 hover:bg-amber-400/20"
              >
                Test Similar Idea in Pre-Flight
                <ShieldAlert className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/autopsy"
                className="inline-flex items-center justify-between rounded-xl border border-border-strong bg-surface-elevated px-3.5 py-2 text-xs font-medium text-foreground hover:border-rose-400/50"
              >
                Run New Autopsy
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
