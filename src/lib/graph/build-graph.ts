import type { Edge, Node } from "@xyflow/react";
import type { NullResultRecord, VerifiedPaper } from "@/types/nullresult";

export type DeadEndNodeKind =
  | "hypothesis"
  | "failure"
  | "confounder"
  | "paper"
  | "pivot";

export interface DeadEndNodeData extends Record<string, unknown> {
  kind: DeadEndNodeKind;
  eyebrow: string;
  title: string;
  body: string;
  badge?: string;
  meta?: string;
  url?: string;
  recordId: string;
  recordTitle: string;
  paper?: VerifiedPaper;
}

export type DeadEndFlowNode = Node<DeadEndNodeData, "deadEndNode">;

const EDGE_BASE = {
  type: "smoothstep" as const,
  style: { strokeWidth: 2 },
};

function short(text: string, max = 96): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/**
 * Builds a clean, layered DAG for a single NullResult experiment:
 * Hypothesis -> Dead-End Failure -> Hidden Confounder -> Verified Papers + Safe Pivot
 */
export function buildSingleRecordGraph(record: NullResultRecord): {
  nodes: DeadEndFlowNode[];
  edges: Edge[];
} {
  const nodes: DeadEndFlowNode[] = [];
  const edges: Edge[] = [];
  const pfx = record.id;

  nodes.push({
    id: `${pfx}:hyp`,
    type: "deadEndNode",
    position: { x: 40, y: 180 },
    data: {
      kind: "hypothesis",
      eyebrow: `${record.id} · Hypothesis`,
      title: short(record.title, 62),
      body: record.hypothesis,
      badge: record.domain,
      meta: `Extractor: ${record.extractionModel}`,
      recordId: record.id,
      recordTitle: record.title,
    },
  });

  nodes.push({
    id: `${pfx}:fail`,
    type: "deadEndNode",
    position: { x: 370, y: 180 },
    data: {
      kind: "failure",
      eyebrow: "Dead-End Condition",
      title: record.reviewer.verdict.replaceAll("_", " "),
      body: record.failureCondition,
      badge: `Severity ${record.severityScore}/100`,
      meta: `Rigor: ${record.reviewer.rigorScore}/100 · ${record.reviewer.modelUsed}`,
      recordId: record.id,
      recordTitle: record.title,
    },
  });

  nodes.push({
    id: `${pfx}:conf`,
    type: "deadEndNode",
    position: { x: 700, y: 40 },
    data: {
      kind: "confounder",
      eyebrow: "Hidden Confounder",
      title: "Silent Variable Behind Failure",
      body: record.hiddenConfounder,
      badge: "Root Cause Link",
      meta: record.rootCause,
      recordId: record.id,
      recordTitle: record.title,
    },
  });

  nodes.push({
    id: `${pfx}:pivot`,
    type: "deadEndNode",
    position: { x: 700, y: 310 },
    data: {
      kind: "pivot",
      eyebrow: "Safe Pivot",
      title: "Recommended Next Direction",
      body: record.safePivot,
      badge: "Actionable",
      meta: `${record.reproducibilityChecks.length} reproducibility checks`,
      recordId: record.id,
      recordTitle: record.title,
    },
  });

  edges.push(
    {
      id: `${pfx}:e1`,
      source: `${pfx}:hyp`,
      target: `${pfx}:fail`,
      label: "failed as",
      animated: true,
      ...EDGE_BASE,
      style: { stroke: "#f43f5e", strokeWidth: 2 },
      labelStyle: { fill: "#fda4af", fontSize: 10, fontFamily: "monospace" },
      labelBgStyle: { fill: "#0f1218" },
    },
    {
      id: `${pfx}:e2`,
      source: `${pfx}:fail`,
      target: `${pfx}:conf`,
      label: "confounded by",
      ...EDGE_BASE,
      style: { stroke: "#f59e0b", strokeWidth: 2 },
      labelStyle: { fill: "#fcd34d", fontSize: 10, fontFamily: "monospace" },
      labelBgStyle: { fill: "#0f1218" },
    },
    {
      id: `${pfx}:e3`,
      source: `${pfx}:fail`,
      target: `${pfx}:pivot`,
      label: "pivot to",
      ...EDGE_BASE,
      style: { stroke: "#34d399", strokeWidth: 2 },
      labelStyle: { fill: "#6ee7b7", fontSize: 10, fontFamily: "monospace" },
      labelBgStyle: { fill: "#0f1218" },
    }
  );

  // Attach real verified papers on the rightmost column (up to 6 for rich evidence view)
  const visiblePapers = record.papers.slice(0, 6);
  visiblePapers.forEach((paper, idx) => {
    const pid = `${pfx}:paper:${idx}`;
    const y = idx * 175 - Math.max(0, (visiblePapers.length - 3) * 70);

    nodes.push({
      id: pid,
      type: "deadEndNode",
      position: { x: 1040, y },
      data: {
        kind: "paper",
        eyebrow: `${paper.source.toUpperCase()} · ${paper.year ?? "n.d."}`,
        title: short(paper.title, 64),
        body: paper.abstractSnippet,
        badge: paper.relation,
        meta: paper.doi ? `DOI: ${paper.doi}` : paper.venue ?? "Verified Link",
        url: paper.url,
        recordId: record.id,
        recordTitle: record.title,
        paper,
      },
    });

    edges.push({
      id: `${pfx}:ep:${idx}`,
      source: `${pfx}:conf`,
      target: pid,
      label: paper.relation.toLowerCase(),
      ...EDGE_BASE,
      style: { stroke: "#a78bfa", strokeWidth: 1.8, strokeDasharray: "5 4" },
      labelStyle: { fill: "#ddd6fe", fontSize: 10, fontFamily: "monospace" },
      labelBgStyle: { fill: "#0f1218" },
    });
  });

  return { nodes, edges };
}

/**
 * Builds the Global Dead-End Knowledge Map connecting ALL saved + seeded experiments
 * horizontally into parallel swimlanes, highlighting shared domain/tag clusters.
 */
export function buildGlobalKnowledgeGraph(records: NullResultRecord[]): {
  nodes: DeadEndFlowNode[];
  edges: Edge[];
} {
  const nodes: DeadEndFlowNode[] = [];
  const edges: Edge[] = [];
  const laneGap = 235;

  records.slice(0, 6).forEach((record, laneIdx) => {
    const y = laneIdx * laneGap;
    const pfx = `g:${record.id}`;

    nodes.push({
      id: `${pfx}:hyp`,
      type: "deadEndNode",
      position: { x: 20, y },
      data: {
        kind: "hypothesis",
        eyebrow: `${record.id} · ${record.domain}`,
        title: short(record.title, 54),
        body: record.hypothesis,
        badge: record.isSeeded ? "Seeded" : "Live Autopsy",
        recordId: record.id,
        recordTitle: record.title,
      },
    });

    nodes.push({
      id: `${pfx}:fail`,
      type: "deadEndNode",
      position: { x: 350, y },
      data: {
        kind: "failure",
        eyebrow: record.reviewer.verdict.replaceAll("_", " "),
        title: `Severity ${record.severityScore}/100`,
        body: short(record.failureCondition, 110),
        badge: `Rigor ${record.reviewer.rigorScore}`,
        meta: record.hiddenConfounder,
        recordId: record.id,
        recordTitle: record.title,
      },
    });

    nodes.push({
      id: `${pfx}:pivot`,
      type: "deadEndNode",
      position: { x: 680, y },
      data: {
        kind: "pivot",
        eyebrow: "Safe Pivot",
        title: "Avoid Dead-End Via",
        body: short(record.safePivot, 110),
        badge: record.papers[0] ? `${record.papers.length} paper(s)` : "Verified",
        recordId: record.id,
        recordTitle: record.title,
      },
    });

    edges.push(
      {
        id: `${pfx}:e1`,
        source: `${pfx}:hyp`,
        target: `${pfx}:fail`,
        animated: !record.isSeeded,
        ...EDGE_BASE,
        style: { stroke: "#f43f5e", strokeWidth: 2 },
      },
      {
        id: `${pfx}:e2`,
        source: `${pfx}:fail`,
        target: `${pfx}:pivot`,
        ...EDGE_BASE,
        style: { stroke: "#34d399", strokeWidth: 2 },
      }
    );

    if (record.papers[0]) {
      const p = record.papers[0];
      const pid = `${pfx}:paper`;
      nodes.push({
        id: pid,
        type: "deadEndNode",
        position: { x: 1010, y },
        data: {
          kind: "paper",
          eyebrow: `${p.source.toUpperCase()} · ${p.year ?? "n.d."}`,
          title: short(p.title, 56),
          body: p.abstractSnippet,
          badge: p.relation,
          meta: p.doi ? `DOI: ${p.doi}` : p.venue ?? "Verified Link",
          url: p.url,
          recordId: record.id,
          recordTitle: record.title,
          paper: p,
        },
      });
      edges.push({
        id: `${pfx}:ep`,
        source: `${pfx}:pivot`,
        target: pid,
        ...EDGE_BASE,
        style: { stroke: "#a78bfa", strokeWidth: 1.8, strokeDasharray: "5 4" },
      });
    }
  });

  // Connect experiments sharing the same domain or overlapping tags subtly
  for (let i = 0; i < Math.min(records.length, 6); i += 1) {
    for (let j = i + 1; j < Math.min(records.length, 6); j += 1) {
      const a = records[i];
      const b = records[j];
      const sameDomain = a.domain.toLowerCase() === b.domain.toLowerCase();
      const sharedTags = a.tags.some((t) =>
        b.tags.some((bt) => bt.toLowerCase() === t.toLowerCase())
      );
      if (sameDomain || sharedTags) {
        edges.push({
          id: `link:${a.id}:${b.id}`,
          source: `g:${a.id}:fail`,
          target: `g:${b.id}:fail`,
          label: sameDomain ? "same domain" : "shared tag",
          type: "default",
          style: { stroke: "#f59e0b", strokeWidth: 1.5, strokeDasharray: "4 4" },
          labelStyle: { fill: "#fcd34d", fontSize: 9, fontFamily: "monospace" },
          labelBgStyle: { fill: "#0f1218" },
        });
      }
    }
  }

  return { nodes, edges };
}
