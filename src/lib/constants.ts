export const APP_CONFIG = {
  name: "NullResult",
  tagline: "The Anti-Paper Engine",
  description:
    "Turn failed experiments into verified, citable Dead-End Knowledge Graphs backed by real published literature.",
  hackathon: "SLAY HACKS 2026",
  version: "0.1.0",
  repoUrl: "https://github.com/your-username/nullresult",
} as const;

export interface NavItem {
  label: string;
  href: string;
  badge?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Autopsy", href: "/autopsy", badge: "AI" },
  { label: "Dead-End Graph", href: "/graph" },
  { label: "Pre-Flight Check", href: "/preflight" },
  { label: "Library", href: "/library" },
];

/**
 * Semantic color vocabulary shared across UI badges, cards, and the React Flow graph.
 * Every node type maps to one distinct laboratory signal color.
 */
export const SIGNAL_LEGEND = [
  {
    key: "hypothesis",
    label: "Hypothesis",
    description: "Original claim tested",
    colorClass: "bg-sky-400",
    borderClass: "border-sky-400/30",
    textClass: "text-sky-300",
  },
  {
    key: "failure",
    label: "Dead-End Condition",
    description: "Exact failure boundary",
    colorClass: "bg-rose-500",
    borderClass: "border-rose-500/30",
    textClass: "text-rose-300",
  },
  {
    key: "confounder",
    label: "Hidden Confounder",
    description: "Silent variable behind failure",
    colorClass: "bg-amber-400",
    borderClass: "border-amber-400/30",
    textClass: "text-amber-300",
  },
  {
    key: "paper",
    label: "Verified Citation",
    description: "Real DOI from OpenAlex / arXiv",
    colorClass: "bg-violet-400",
    borderClass: "border-violet-400/30",
    textClass: "text-violet-300",
  },
  {
    key: "pivot",
    label: "Safe Pivot",
    description: "Recommended next direction",
    colorClass: "bg-emerald-400",
    borderClass: "border-emerald-400/30",
    textClass: "text-emerald-300",
  },
] as const;

export const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Ingest Messy Evidence",
    detail: "Paste a failed .ipynb Jupyter notebook, traceback log, or raw lab notes.",
    accent: "text-sky-300 border-sky-400/25 bg-sky-400/5",
  },
  {
    step: "02",
    title: "Dual-Model Autopsy",
    detail: "Gemini extracts the failure anatomy; Groq Reviewer #2 hunts for bugs & leakage.",
    accent: "text-rose-300 border-rose-500/25 bg-rose-500/5",
  },
  {
    step: "03",
    title: "Real Paper Verification",
    detail: "Live OpenAlex, arXiv & Semantic Scholar search attaches genuine DOIs — zero hallucinations.",
    accent: "text-violet-300 border-violet-400/25 bg-violet-400/5",
  },
  {
    step: "04",
    title: "Map & Cite the Dead-End",
    detail: "Explore the interactive knowledge graph and export a SHA-256 stamped Anti-Paper card.",
    accent: "text-emerald-300 border-emerald-400/25 bg-emerald-400/5",
  },
] as const;
