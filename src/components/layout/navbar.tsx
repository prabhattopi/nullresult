"use client";

import Link from "next/link";
import { useState } from "react";
import { FlaskConical, Menu, X } from "lucide-react";
import { APP_CONFIG } from "@/lib/constants";

const ANCHOR_LINKS = [
  { label: "Autopsy Studio", href: "/autopsy" },
  { label: "Pipeline", href: "/#pipeline" },
  { label: "Signal Map", href: "/#anatomy" },
  { label: "Preview", href: "/#preview" },
] as const;

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border-subtle/80 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <Link
          href="/"
          className="group flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 shadow-inner transition-transform group-hover:scale-105">
            <FlaskConical className="h-4.5 w-4.5" strokeWidth={2.2} />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-[15px] font-semibold tracking-tight">
              {APP_CONFIG.name}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              Anti-Paper Engine
            </span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {ANCHOR_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3.5 py-2 text-sm text-muted transition-colors hover:bg-surface-elevated hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right status badge */}
        <div className="hidden items-center gap-3 md:flex">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/8 px-3 py-1 font-mono text-[11px] text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            PHASE 4 · CITATIONS LIVE
          </span>
          <Link
            href="/autopsy"
            className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3.5 py-1.5 text-sm font-medium text-rose-100 transition-all hover:bg-rose-500/25"
          >
            Open Autopsy Studio
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle text-muted hover:text-foreground md:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-border-subtle bg-surface/95 px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {ANCHOR_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-elevated hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 border-t border-border-subtle pt-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/8 px-3 py-1 font-mono text-[11px] text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                PHASE 4 · CITATIONS LIVE
              </span>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
