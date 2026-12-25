import Groq from "groq-sdk";
import { getServerEnv } from "@/lib/env";
import { searchArxiv } from "@/lib/literature/arxiv";
import { searchOpenAlex } from "@/lib/literature/openalex";
import { searchSemanticScholar } from "@/lib/literature/semantic-scholar";
import type { PaperRelation, VerifiedPaper } from "@/types/nullresult";

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "into",
  "over",
  "under",
  "using",
  "based",
  "when",
  "does",
  "have",
  "will",
  "are",
  "was",
  "were",
  "not",
  "can",
  "more",
  "than",
  "also",
  "model",
  "models",
  "data",
  "study",
  "analysis",
  "method",
  "approach",
]);

function tokenize(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  return new Set(words);
}

function normalizeKey(paper: VerifiedPaper): string {
  if (paper.doi) return `doi:${paper.doi.toLowerCase()}`;
  return `title:${paper.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 64)}`;
}

function scoreRelevance(paper: VerifiedPaper, contextTokens: Set<string>): number {
  if (contextTokens.size === 0) return 50;
  const paperTokens = tokenize(`${paper.title} ${paper.abstractSnippet}`);
  let overlap = 0;
  for (const token of paperTokens) {
    if (contextTokens.has(token)) overlap += 1;
  }
  const ratio = overlap / Math.min(contextTokens.size, 14);
  const recencyBonus = paper.year && paper.year >= 2022 ? 8 : 0;
  const doiBonus = paper.doi ? 6 : 0;
  return Math.max(22, Math.min(99, Math.round(35 + ratio * 55 + recencyBonus + doiBonus)));
}

export interface VerifyPapersInput {
  queries: string[];
  title: string;
  hypothesis: string;
  rootCause: string;
  tags: string[];
}

export interface VerifyPapersStats {
  openalexCount: number;
  arxivCount: number;
  semanticScholarCount: number;
  deduplicatedCount: number;
  sourceErrors: string[];
  classifiedByAi: boolean;
  durationMs: number;
}

/**
 * Classifies how each ALREADY-FETCHED real paper relates to the failed experiment.
 * Because the LLM only sees real API papers and returns { id, relation }, it is
 * mathematically impossible for this step to invent fake papers or DOIs.
 */
async function classifyPaperRelations(
  papers: VerifiedPaper[],
  input: VerifyPapersInput
): Promise<{ papers: VerifiedPaper[]; classified: boolean }> {
  const env = getServerEnv();
  if (!env.groqApiKey || papers.length === 0) {
    return { papers, classified: false };
  }

  try {
    const groq = new Groq({ apiKey: env.groqApiKey });
    const digest = papers.map((p, idx) => ({
      index: idx,
      title: p.title,
      year: p.year,
      abstract: p.abstractSnippet,
    }));

    const completion = await groq.chat.completions.create({
      model: env.groqModel,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You classify each REAL paper's relationship to a failed ML/science experiment. Be decisive — do NOT label everything RELATED. Definitions: EXPLAINS (reveals mechanism, confounder, tokenization/leakage/chunking flaw behind the failure), SUPPORTS (provides empirical evidence backing the negative finding), CONTRADICTS (shows the method CAN succeed under specific conditions or refutes the dead-end), RELATED (only loosely adjacent topic). Return JSON strictly as {\"items\":[{\"index\":0,\"relation\":\"EXPLAINS\"}]}.",
        },
        {
          role: "user",
          content: `FAILED EXPERIMENT:
Title: ${input.title}
Hypothesis: ${input.hypothesis}
Observed Root Cause: ${input.rootCause}

REAL FETCHED PAPERS:
${JSON.stringify(digest)}`,
        },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) return { papers, classified: false };

    const parsed = JSON.parse(content) as {
      items?: Array<{ index?: number; relation?: string }>;
    };
    const allowed = new Set<PaperRelation>([
      "EXPLAINS",
      "CONTRADICTS",
      "SUPPORTS",
      "RELATED",
    ]);

    const updated = papers.map((p) => ({ ...p }));
    for (const item of parsed.items ?? []) {
      if (
        typeof item.index === "number" &&
        item.index >= 0 &&
        item.index < updated.length &&
        typeof item.relation === "string" &&
        allowed.has(item.relation as PaperRelation)
      ) {
        updated[item.index].relation = item.relation as PaperRelation;
      }
    }

    return { papers: updated, classified: true };
  } catch {
    return { papers, classified: false };
  }
}

/**
 * Orchestrates live multi-source scholarly verification across OpenAlex, arXiv,
 * and Semantic Scholar in parallel, deduplicates, ranks by relevance, and tags relations.
 */
export async function verifyLiterature(input: VerifyPapersInput): Promise<{
  papers: VerifiedPaper[];
  stats: VerifyPapersStats;
}> {
  const start = Date.now();
  const topQueries = input.queries.filter((q) => q.trim().length > 2).slice(0, 2);
  if (topQueries.length === 0) {
    topQueries.push(input.title.slice(0, 60));
  }

  const tasks: Array<Promise<{ source: string; papers: VerifiedPaper[] }>> = [];
  for (const query of topQueries) {
    tasks.push(
      searchOpenAlex(query, 4).then((papers) => ({ source: "openalex", papers }))
    );
    tasks.push(
      searchArxiv(query, 3).then((papers) => ({ source: "arxiv", papers }))
    );
  }
  // Fire Semantic Scholar once to stay well inside public rate limits
  tasks.push(
    searchSemanticScholar(topQueries[0], 3).then((papers) => ({
      source: "semantic_scholar",
      papers,
    }))
  );

  const settled = await Promise.allSettled(tasks);

  let openalexCount = 0;
  let arxivCount = 0;
  let semanticScholarCount = 0;
  const sourceErrors: string[] = [];
  const rawPapers: VerifiedPaper[] = [];

  for (const result of settled) {
    if (result.status === "fulfilled") {
      if (result.value.source === "openalex")
        openalexCount += result.value.papers.length;
      if (result.value.source === "arxiv") arxivCount += result.value.papers.length;
      if (result.value.source === "semantic_scholar")
        semanticScholarCount += result.value.papers.length;
      rawPapers.push(...result.value.papers);
    } else {
      sourceErrors.push(
        result.reason instanceof Error
          ? result.reason.message
          : "Scholarly API request failed"
      );
    }
  }

  // Deduplicate by DOI or normalized title
  const dedupedMap = new Map<string, VerifiedPaper>();
  for (const paper of rawPapers) {
    const key = normalizeKey(paper);
    const existing = dedupedMap.get(key);
    if (!existing) {
      dedupedMap.set(key, paper);
    } else if (
      paper.abstractSnippet.length > existing.abstractSnippet.length
    ) {
      dedupedMap.set(key, paper);
    }
  }

  const contextTokens = tokenize(
    `${input.title} ${input.hypothesis} ${input.rootCause} ${input.tags.join(" ")}`
  );

  const ranked = Array.from(dedupedMap.values())
    .map((p) => ({
      ...p,
      relevanceScore: scoreRelevance(p, contextTokens),
    }))
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, 7);

  const { papers: classifiedPapers, classified } = await classifyPaperRelations(
    ranked,
    input
  );

  return {
    papers: classifiedPapers,
    stats: {
      openalexCount,
      arxivCount,
      semanticScholarCount,
      deduplicatedCount: classifiedPapers.length,
      sourceErrors,
      classifiedByAi: classified,
      durationMs: Date.now() - start,
    },
  };
}
