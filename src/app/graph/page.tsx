import type { Metadata } from "next";
import { KnowledgeGraphStudio } from "@/components/graph/knowledge-graph-studio";

export const metadata: Metadata = {
  title: "Dead-End Knowledge Graph",
  description:
    "Explore interactive causal chains connecting hypotheses, failure boundaries, confounders, verified OpenAlex/arXiv citations, and safe pivots.",
};

export default function GraphPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
      <header className="mb-6 max-w-2xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-sky-300">
          Phase 5 · Interactive React Flow Map
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Dead-End Knowledge Graph
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Inspect how failed hypotheses, hidden confounders, verified papers, and
          recommended pivots connect. Run an autopsy in{" "}
          <span className="text-foreground">/autopsy</span> and it appears right
          here automatically.
        </p>
      </header>

      <KnowledgeGraphStudio />
    </div>
  );
}
