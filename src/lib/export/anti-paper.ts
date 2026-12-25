import type { NullResultRecord } from "@/types/nullresult";

function sanitizeKey(id: string): string {
  return id.toLowerCase().replace(/[^a-z0-9]/g, "_");
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/\r?\n/g, " ").replace(/"/g, '""');
  return `"${safe}"`;
}

/**
 * Generates a standard BibTeX citation for a NullResult Anti-Paper Card.
 */
export function generateBibtex(record: NullResultRecord): string {
  const year = record.createdAt.slice(0, 4) || "2026";
  const key = `nullresult_${sanitizeKey(record.id)}`;
  const refsNote =
    record.papers.length > 0
      ? ` Verified refs: ${record.papers
          .slice(0, 3)
          .map((p) => p.doi || p.url)
          .join(", ")}.`
      : "";

  return `@misc{${key},
  title        = {{${record.title}}},
  author       = {${record.authorName}},
  year         = {${year}},
  howpublished = {NullResult Negative-Results Archive (${record.id})},
  note         = {Verdict: ${record.reviewer.verdict}; Rigor: ${record.reviewer.rigorScore}/100; SHA-256: ${record.sha256.slice(0, 16)}.${refsNote}}
}`;
}

/**
 * Generates a publishable Markdown preprint summary (Anti-Paper) with verified DOIs.
 */
export function generateMarkdownCard(record: NullResultRecord): string {
  const papersSection =
    record.papers.length > 0
      ? record.papers
          .map(
            (p) =>
              `- **[${p.relation}]** ${p.title} (${p.year ?? "n.d."}) — ${p.doi ? `https://doi.org/${p.doi}` : p.url}`
          )
          .join("\n")
      : "- No external papers attached yet.";

  const checksSection = record.reproducibilityChecks
    .map((c) => `- [ ] ${c}`)
    .join("\n");

  return `# ${record.title}

- **Preprint ID:** \`${record.id}\`
- **Domain:** ${record.domain}
- **Author:** ${record.authorName}
- **Verdict (Reviewer #2):** \`${record.reviewer.verdict}\` · Rigor: **${record.reviewer.rigorScore}/100** · Severity: **${record.severityScore}/100**
- **SHA-256 Fingerprint:** \`${record.sha256}\`

## Hypothesis Tested
${record.hypothesis}

## Method & Setup
${record.methodSummary}

## Exact Failure Boundary
${record.failureCondition}

## Root Cause
${record.rootCause}

## Hidden Confounder
${record.hiddenConfounder}

## Reviewer #2 Audit (${record.reviewer.modelUsed})
> "${record.reviewer.headline}"

${record.reviewer.summary}

## Recommended Safe Pivot
${record.safePivot}

## Reproducibility Checklist
${checksSection}

## Verified References (OpenAlex / arXiv / Semantic Scholar)
${papersSection}
`;
}

/**
 * Exports records as RFC-4180 CSV structured directly for Adaption Labs
 * `client.datasets.upload_file(..., column_mapping={"prompt": "instruction", "completion": "response"})`.
 */
export function generateAdaptionCsv(records: NullResultRecord[]): string {
  const header = [
    "instruction",
    "response",
    "domain",
    "verdict",
    "rigor_score",
    "severity_score",
    "sha256",
  ].join(",");

  const rows = records.map((r) => {
    const instruction = `Audit this planned or failed ${r.domain} experiment for dead-end risks, confounders, and safe pivots. Hypothesis: ${r.hypothesis} Setup: ${r.methodSummary} Observed outcome: ${r.failureCondition}`;
    const response = `Verdict: ${r.reviewer.verdict} (Rigor ${r.reviewer.rigorScore}/100, Severity ${r.severityScore}/100). Root Cause: ${r.rootCause} Hidden Confounder: ${r.hiddenConfounder} Reviewer #2 Critique: ${r.reviewer.headline} Safe Pivot: ${r.safePivot}`;

    return [
      escapeCsvCell(instruction),
      escapeCsvCell(response),
      escapeCsvCell(r.domain),
      escapeCsvCell(r.reviewer.verdict),
      String(r.reviewer.rigorScore),
      String(r.severityScore),
      escapeCsvCell(r.sha256),
    ].join(",");
  });

  return [header, ...rows].join("\n");
}

/**
 * Exports records as JSONL suitable for fine-tuning or Adaption Labs pipelines.
 */
export function generateAdaptionJsonl(records: NullResultRecord[]): string {
  return records
    .map((r) =>
      JSON.stringify({
        id: r.id,
        domain: r.domain,
        verdict: r.reviewer.verdict,
        rigor_score: r.reviewer.rigorScore,
        severity_score: r.severityScore,
        sha256: r.sha256,
        instruction: `Audit this ${r.domain} experiment hypothesis and failure trace. Hypothesis: ${r.hypothesis} Failure: ${r.failureCondition}`,
        response: `Verdict: ${r.reviewer.verdict}. Root cause: ${r.rootCause} Hidden confounder: ${r.hiddenConfounder} Safe pivot: ${r.safePivot}`,
        verified_dois: r.papers.map((p) => p.doi || p.url),
      })
    )
    .join("\n");
}
