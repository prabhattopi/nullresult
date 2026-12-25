import type { Metadata } from "next";
import { IngestionStudio } from "@/components/autopsy/ingestion-studio";

export const metadata: Metadata = {
  title: "Autopsy Studio",
  description:
    "Ingest failed .ipynb Jupyter notebooks, traceback logs, or raw lab notes to extract forensic failure signals and SHA-256 fingerprints.",
};

export default function AutopsyPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <header className="mb-8 max-w-2xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-rose-300">
          Phase 2 · Evidence Ingestion Engine
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Autopsy Studio
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
          Drop a failed Jupyter notebook (`.ipynb`), training log, or raw lab notes.
          NullResult deterministically parses cells, strips ANSI noise, extracts
          failure signals, and stamps a cryptographic SHA-256 reproducibility hash
          before AI analysis.
        </p>
      </header>

      <IngestionStudio />
    </div>
  );
}
