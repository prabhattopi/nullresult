import { APP_CONFIG } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="border-t border-border-subtle/80 bg-background/70">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-muted sm:flex-row sm:items-center sm:px-6">
        <div className="flex flex-col gap-1">
          <p className="font-medium text-foreground">
            {APP_CONFIG.name}{" "}
            <span className="font-mono text-[11px] text-muted">
              v{APP_CONFIG.version}
            </span>
          </p>
          <p>
            Built for{" "}
            <span className="text-foreground">{APP_CONFIG.hackathon}</span> — Open
            science shouldn&apos;t hide its dead ends.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
          <span className="rounded-md border border-border-subtle bg-surface px-2.5 py-1">
            Next.js 16 + React 19
          </span>
          <span className="rounded-md border border-border-subtle bg-surface px-2.5 py-1">
            OpenAlex · arXiv · Semantic Scholar
          </span>
          <span className="rounded-md border border-border-subtle bg-surface px-2.5 py-1">
            MIT License
          </span>
        </div>
      </div>
    </footer>
  );
}
