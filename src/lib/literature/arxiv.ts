import type { VerifiedPaper } from "@/types/nullresult";

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTag(block: string, tag: string): string | null {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return match ? decodeXmlEntities(match[1]) : null;
}

function extractAllTags(block: string, tag: string): string[] {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "gi");
  const results: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(block)) !== null) {
    const val = decodeXmlEntities(match[1]);
    if (val) results.push(val);
  }
  return results;
}

/**
 * Queries the official arXiv Atom API without heavy XML parser dependencies.
 */
export async function searchArxiv(
  query: string,
  maxResults = 3
): Promise<VerifiedPaper[]> {
  const cleanedQuery = query.replace(/["()]/g, " ").trim();
  const params = new URLSearchParams({
    search_query: `all:${cleanedQuery}`,
    start: "0",
    max_results: String(maxResults),
    sortBy: "relevance",
    sortOrder: "descending",
  });

  const response = await fetch(
    `https://export.arxiv.org/api/query?${params.toString()}`,
    {
      headers: { "User-Agent": "NullResult/0.1 (SLAY-HACKS-2026)" },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(`arXiv HTTP ${response.status}`);
  }

  const xml = await response.text();
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/gi) ?? [];
  const papers: VerifiedPaper[] = [];

  for (const entry of entries) {
    const idUrl = extractTag(entry, "id");
    const title = extractTag(entry, "title");
    if (!idUrl || !title || !idUrl.startsWith("http")) continue;

    const summary = extractTag(entry, "summary") ?? "";
    const published = extractTag(entry, "published");
    const year = published ? Number.parseInt(published.slice(0, 4), 10) : null;
    const rawDoi = extractTag(entry, "arxiv:doi");
    const arxivId = idUrl.split("/abs/").pop()?.trim() ?? idUrl;
    const authorBlocks = entry.match(/<author>[\s\S]*?<\/author>/gi) ?? [];
    const authors = authorBlocks
      .map((b) => extractTag(b, "name"))
      .filter((n): n is string => Boolean(n))
      .slice(0, 5);
    const categories = extractAllTags(entry, "category").slice(0, 1);

    const httpsUrl = idUrl.replace(/^http:\/\//i, "https://");

    papers.push({
      id: `arxiv:${arxivId}`,
      title,
      authors: authors.length > 0 ? authors : ["Unknown authors"],
      year: Number.isFinite(year) ? year : null,
      venue: categories[0] || "arXiv Preprint",
      source: "arxiv",
      url: httpsUrl,
      doi: rawDoi || (arxivId ? `10.48550/arXiv.${arxivId.replace(/v\d+$/i, "")}` : null),
      abstractSnippet: summary
        ? summary.slice(0, 280) + (summary.length > 280 ? "…" : "")
        : "Open arXiv preprint link to view full abstract and PDF.",
      relation: "RELATED",
      relevanceScore: 50,
    });
  }

  return papers;
}
