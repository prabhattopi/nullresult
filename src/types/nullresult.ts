import { z } from "zod";

/**
 * Verdict classification produced by the adversarial "Reviewer #2" critic.
 * Separates genuine scientific dead-ends from fixable implementation mistakes.
 */
export const VerdictSchema = z.enum([
  "TRUE_DEAD_END",
  "METHODOLOGY_BUG",
  "HYPERPARAM_ISSUE",
  "DATA_LEAKAGE",
  "INCONCLUSIVE",
]);
export type Verdict = z.infer<typeof VerdictSchema>;

export const SourceTypeSchema = z.enum(["ipynb", "log", "notes"]);
export type SourceType = z.infer<typeof SourceTypeSchema>;

export const PaperSourceSchema = z.enum([
  "openalex",
  "arxiv",
  "semantic_scholar",
]);
export type PaperSource = z.infer<typeof PaperSourceSchema>;

export const PaperRelationSchema = z.enum([
  "EXPLAINS",
  "CONTRADICTS",
  "SUPPORTS",
  "RELATED",
]);
export type PaperRelation = z.infer<typeof PaperRelationSchema>;

/**
 * A real, externally verified scholarly paper (never LLM-invented).
 */
export const VerifiedPaperSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  authors: z.array(z.string()),
  year: z.number().int().nullable(),
  venue: z.string().nullable(),
  source: PaperSourceSchema,
  url: z.string().url(),
  doi: z.string().nullable(),
  abstractSnippet: z.string(),
  relation: PaperRelationSchema,
  relevanceScore: z.number().min(0).max(100),
});
export type VerifiedPaper = z.infer<typeof VerifiedPaperSchema>;

/**
 * Output of the Groq adversarial Reviewer #2 critic cross-check.
 */
export const ReviewerCritiqueSchema = z.object({
  verdict: VerdictSchema,
  rigorScore: z.number().min(0).max(100),
  isGenuineDeadEnd: z.boolean(),
  headline: z.string(),
  redFlags: z.array(z.string()),
  blindSpots: z.array(z.string()),
  suggestedControls: z.array(z.string()),
  summary: z.string(),
  modelUsed: z.string(),
});
export type ReviewerCritique = z.infer<typeof ReviewerCritiqueSchema>;

/**
 * Structured output returned by the primary Gemini autopsy extraction engine.
 */
export const AutopsyExtractionSchema = z.object({
  title: z.string().min(5).max(140),
  domain: z.string().min(2).max(60),
  tags: z.array(z.string()).min(1).max(8),
  hypothesis: z.string().min(10),
  methodSummary: z.string().min(10),
  hyperparameters: z.array(
    z.object({
      name: z.string(),
      value: z.string(),
    })
  ),
  failureCondition: z.string().min(10),
  rootCause: z.string().min(10),
  hiddenConfounder: z.string().min(10),
  severityScore: z.number().min(0).max(100),
  reproducibilityChecks: z.array(z.string()).min(2).max(6),
  safePivot: z.string().min(10),
  searchQueries: z.array(z.string()).min(2).max(4),
});
export type AutopsyExtraction = z.infer<typeof AutopsyExtractionSchema>;

/**
 * Complete citable NullResult record stored in Supabase / Library / Graph.
 */
export const NullResultRecordSchema = AutopsyExtractionSchema.extend({
  id: z.string(),
  sha256: z.string().min(16),
  sourceType: SourceTypeSchema,
  rawSummary: z.string(),
  papers: z.array(VerifiedPaperSchema),
  reviewer: ReviewerCritiqueSchema,
  createdAt: z.string(),
  authorName: z.string().default("Anonymous Researcher"),
  isSeeded: z.boolean().default(false),
  extractionModel: z.string().default("gemini-3.8-flash"),
});
export type NullResultRecord = z.infer<typeof NullResultRecordSchema>;

/**
 * Deterministic client/server pre-parse output for raw artifacts.
 */
export const ParsedArtifactSchema = z.object({
  sourceType: SourceTypeSchema,
  fileName: z.string().nullable(),
  cellCount: z.number().int().nonnegative(),
  errorCellCount: z.number().int().nonnegative(),
  lineCount: z.number().int().nonnegative(),
  rawChars: z.number().int().nonnegative(),
  cleanChars: z.number().int().nonnegative(),
  detectedErrors: z.array(z.string()),
  detectedMetrics: z.array(z.string()),
  detectedLibraries: z.array(z.string()),
  cleanTranscript: z.string(),
  sha256: z.string(),
  warnings: z.array(z.string()),
});
export type ParsedArtifact = z.infer<typeof ParsedArtifactSchema>;

/**
 * Human-readable metadata for each Reviewer #2 verdict badge.
 */
export const VERDICT_META: Record<
  Verdict,
  { label: string; badgeClass: string; description: string }
> = {
  TRUE_DEAD_END: {
    label: "True Dead-End",
    badgeClass: "border-rose-500/40 bg-rose-500/12 text-rose-300",
    description:
      "Evidence indicates a real scientific or algorithmic limitation worth citing.",
  },
  METHODOLOGY_BUG: {
    label: "Methodology Bug",
    badgeClass: "border-amber-400/40 bg-amber-400/12 text-amber-300",
    description:
      "Failure likely caused by an implementation bug rather than the underlying hypothesis.",
  },
  HYPERPARAM_ISSUE: {
    label: "Hyperparameter Issue",
    badgeClass: "border-sky-400/40 bg-sky-400/12 text-sky-300",
    description:
      "Model setup appears under-tuned; hypothesis cannot yet be rejected.",
  },
  DATA_LEAKAGE: {
    label: "Data Leakage / Bias",
    badgeClass: "border-violet-400/40 bg-violet-400/12 text-violet-300",
    description:
      "Shortcut features or split contamination compromised the evaluation.",
  },
  INCONCLUSIVE: {
    label: "Inconclusive",
    badgeClass: "border-border-strong bg-surface-elevated text-muted",
    description:
      "Insufficient controls or statistical signal to confirm a dead end.",
  },
};
