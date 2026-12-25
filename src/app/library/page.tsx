import type { Metadata } from "next";
import { LibraryStudio } from "@/components/library/library-studio";

export const metadata: Metadata = {
  title: "Anti-Paper Library",
  description:
    "Browse, cite, export (BibTeX, Markdown, PDF, Adaption Labs CSV/JSONL), and sync SHA-256 stamped NullResult records to Supabase.",
};

export default function LibraryPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <header className="mb-8 max-w-2xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-violet-300">
          Phase 6 · Citable Archive, Supabase &amp; Adaption Labs
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Anti-Paper Library
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Inspect citable negative-result cards with BibTeX, Markdown, and PDF
          exports, sync records to Supabase Postgres, or export curated training
          datasets directly into Adaption Labs.
        </p>
      </header>

      <LibraryStudio />
    </div>
  );
}
