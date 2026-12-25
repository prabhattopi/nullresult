import type { VerifiedPaper } from "@/types/nullresult";

interface S2Paper {
  paperId?: string;
  title?: string;
  abstract?: string | null;
  year?: number | null;
  venue?: string | null;
  url?: string | null;
  authors?: Array<{ name?: string }>;
  externalIds?: { DOI?: string; ArXiv?: string } | null;
}

interface S2Response {
  data?: S2Paper[];
}

/**
 * Queries Semantic Scholar public Graph API. Gracefully yields errors so
 * public 429 rate-limits never disrupt OpenAlex or arXiv results.
 */
export async function searchSemanticScholar(
  query: string,
  limit = 3
): Promise<VerifiedPaper[]> {
  const params = new URLSearchParams({
    query,
    limit: String(limit),
    fields: "title,authors,year,venue,abstract,externalIds,url",
  });

  const response = await fetch(
    `https://api.semanticscholar.org/graph/v1/paper/search?${params.toString()}`,
    {
      headers: { Accept: "application/json", "User-Agent": "NullResult/0.1" },
      signal: AbortSignal.timeout(6500),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(`Semantic Scholar HTTP ${response.status}`);
  }

  const data = (await response.json()) as S2Response;
  const rows = Array.isArray(data.data) ? data.data : [];
  const papers: VerifiedPaper[] = [];

  for (const row of rows) {
    const title = row.title?.trim();
    if (!title) continue;

    const doi = row.externalIds?.DOI?.trim() || null;
    const url =
      (doi ? `https://doi.org/${doi}` : null) ||
      row.url ||
      (row.externalIds?.ArXiv
        ? `https://arxiv.org/abs/${row.externalIds.ArXiv}`
        : "");
    if (!url.startsWith("http")) continue;

    const authors = (row.authors ?? [])
      .map((a) => a.name?.trim())
      .filter((n): n is string => Boolean(n))
      .slice(0, 5);

    const abstractText = row.abstract?.trim() ?? "";

    papers.push({
      id: `s2:${row.paperId ?? doi ?? title.slice(0, 20)}`,
      title,
      authors: authors.length > 0 ? authors : ["Unknown authors"],
      year: row.year ?? null,
      venue: row.venue?.trim() || null,
      source: "semantic_scholar",
      url,
      doi,
      abstractSnippet: abstractText
        ? abstractText.slice(0, 280) + (abstractText.length > 280 ? "…" : "")
        : "Abstract unavailable on Semantic Scholar; open source link for details.",
      relation: "RELATED",
      relevanceScore: 50,
    });
  }

  return papers;
}
