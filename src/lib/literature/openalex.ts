import { getServerEnv } from "@/lib/env";
import type { VerifiedPaper } from "@/types/nullresult";

interface OpenAlexAuthor {
  author?: { display_name?: string };
}

interface OpenAlexWork {
  id?: string;
  doi?: string | null;
  title?: string | null;
  publication_year?: number | null;
  authorships?: OpenAlexAuthor[];
  primary_location?: {
    landing_page_url?: string | null;
    source?: { display_name?: string | null } | null;
  } | null;
  abstract_inverted_index?: Record<string, number[]> | null;
}

interface OpenAlexResponse {
  results?: OpenAlexWork[];
}

/**
 * Reconstructs readable abstract prose from OpenAlex's inverted word-position index.
 */
function reconstructAbstract(
  index: Record<string, number[]> | null | undefined
): string {
  if (!index) return "";
  const words: string[] = [];
  for (const [word, positions] of Object.entries(index)) {
    for (const pos of positions) {
      if (pos >= 0 && pos < 500) words[pos] = word;
    }
  }
  return words.filter(Boolean).join(" ").trim();
}

function normalizeDoi(raw: string | null | undefined): string | null {
  if (!raw) return null;
  return raw.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "").trim() || null;
}

export async function searchOpenAlex(
  query: string,
  perPage = 4
): Promise<VerifiedPaper[]> {
  const { openAlexEmail } = getServerEnv();
  const params = new URLSearchParams({
    search: query,
    "per-page": String(perPage),
    select:
      "id,doi,title,publication_year,authorships,primary_location,abstract_inverted_index",
  });
  if (openAlexEmail) params.set("mailto", openAlexEmail);

  const response = await fetch(
    `https://api.openalex.org/works?${params.toString()}`,
    {
      headers: {
        Accept: "application/json",
        "User-Agent": openAlexEmail
          ? `NullResult/0.1 (mailto:${openAlexEmail})`
          : "NullResult/0.1",
      },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(`OpenAlex HTTP ${response.status}`);
  }

  const data = (await response.json()) as OpenAlexResponse;
  const works = Array.isArray(data.results) ? data.results : [];

  const papers: VerifiedPaper[] = [];
  for (const work of works) {
    const title = work.title?.trim();
    if (!title) continue;

    const doi = normalizeDoi(work.doi);
    const url =
      (doi ? `https://doi.org/${doi}` : null) ||
      work.primary_location?.landing_page_url ||
      work.id ||
      "";
    if (!url.startsWith("http")) continue;

    const authors = (work.authorships ?? [])
      .map((a) => a.author?.display_name?.trim())
      .filter((name): name is string => Boolean(name))
      .slice(0, 5);

    const abstractText = reconstructAbstract(work.abstract_inverted_index);

    papers.push({
      id: `openalex:${work.id?.split("/").pop() ?? doi ?? title.slice(0, 20)}`,
      title,
      authors: authors.length > 0 ? authors : ["Unknown authors"],
      year: work.publication_year ?? null,
      venue: work.primary_location?.source?.display_name ?? null,
      source: "openalex",
      url,
      doi,
      abstractSnippet: abstractText
        ? abstractText.slice(0, 280) + (abstractText.length > 280 ? "…" : "")
        : "Abstract not indexed by OpenAlex; open source link to inspect full paper.",
      relation: "RELATED",
      relevanceScore: 50,
    });
  }

  return papers;
}
