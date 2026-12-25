import Groq from "groq-sdk";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";

const CandidateSchema = z.object({
  id: z.string(),
  title: z.string(),
  domain: z.string(),
  tags: z.array(z.string()),
  hypothesis: z.string(),
  failureCondition: z.string(),
  hiddenConfounder: z.string(),
  safePivot: z.string(),
  verdict: z.string(),
  severityScore: z.number(),
  rigorScore: z.number().optional(),
});

const PreflightRequestSchema = z.object({
  plannedIdea: z.string().min(15, "Describe your planned experiment (at least 15 chars)."),
  records: z.array(CandidateSchema).min(1),
});

const AdvisorySchema = z.object({
  riskScore: z.number().min(0).max(100),
  decision: z.enum(["PROCEED", "PROCEED_WITH_CAUTION", "HIGH_COLLISION_PIVOT"]),
  headline: z.string(),
  warnings: z.array(z.string()).min(1).max(4),
  checksBeforeRunning: z.array(z.string()).min(2).max(4),
  recommendedPivot: z.string(),
  matchedIds: z.array(z.string()),
});

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "into",
  "using",
  "will",
  "want",
  "plan",
  "planning",
  "try",
  "trying",
  "build",
  "train",
  "model",
  "data",
  "use",
]);

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOPWORDS.has(w))
  );
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const { plannedIdea, records } = PreflightRequestSchema.parse(body);

    const ideaTokens = tokenize(plannedIdea);
    const ranked = records
      .map((rec) => {
        const recTokens = tokenize(
          `${rec.title} ${rec.domain} ${rec.tags.join(" ")} ${rec.hypothesis} ${rec.failureCondition} ${rec.hiddenConfounder}`
        );
        let overlap = 0;
        for (const t of ideaTokens) {
          if (recTokens.has(t)) overlap += 1;
        }
        const score =
          ideaTokens.size > 0
            ? Math.min(99, Math.round((overlap / Math.min(ideaTokens.size, 8)) * 90))
            : 0;
        return { record: rec, lexicalScore: score };
      })
      .sort((a, b) => b.lexicalScore - a.lexicalScore)
      .slice(0, 4);

    const env = getServerEnv();
    if (!env.groqApiKey) {
      const top = ranked[0];
      const risk = top ? top.lexicalScore : 15;
      return NextResponse.json({
        ok: true,
        matches: ranked,
        advisory: {
          riskScore: risk,
          decision:
            risk >= 60
              ? "HIGH_COLLISION_PIVOT"
              : risk >= 30
                ? "PROCEED_WITH_CAUTION"
                : "PROCEED",
          headline:
            risk >= 60 && top
              ? `High overlap with dead-end ${top.record.id}: ${top.record.title}`
              : "Review matched dead-ends before starting your run.",
          warnings: top
            ? [top.record.failureCondition, top.record.hiddenConfounder]
            : ["No strong overlap detected in current library."],
          checksBeforeRunning: top
            ? ["Verify the known confounder before training.", "Run a small controlled baseline first."]
            : ["Define a simple baseline and validation split."],
          recommendedPivot: top?.record.safePivot ?? "Proceed with a clean baseline.",
          matchedIds: ranked.filter((m) => m.lexicalScore >= 20).map((m) => m.record.id),
        },
        modelUsed: "lexical-matcher",
      });
    }

    const groq = new Groq({ apiKey: env.groqApiKey });
    const completion = await groq.chat.completions.create({
      model: env.groqModel,
      temperature: 0.15,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are NullResult Pre-Flight Collision Checker. Compare a researcher's planned experiment against recorded failed experiments and warn them BEFORE they waste GPU hours. Output valid JSON strictly matching the schema.",
        },
        {
          role: "user",
          content: `PLANNED EXPERIMENT:
"""
${plannedIdea}
"""

CLOSEST RECORDED DEAD-ENDS:
${JSON.stringify(ranked, null, 2)}

Return JSON:
{
  "riskScore": 0-100 integer (0 = completely novel/safe, 100 = identical to a proven failure),
  "decision": "PROCEED" | "PROCEED_WITH_CAUTION" | "HIGH_COLLISION_PIVOT",
  "headline": "One sharp warning or green-light sentence (max 140 chars)",
  "warnings": ["1 to 4 concrete risks referencing exact matched dead-end IDs if relevant"],
  "checksBeforeRunning": ["2 to 4 quick pre-flight checks to run in <1 hour"],
  "recommendedPivot": "Specific concrete safer design",
  "matchedIds": ["IDs from the recorded dead-ends that truly collide with this idea"]
}`,
        },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) throw new Error("Empty advisory response from Groq.");

    const advisory = AdvisorySchema.parse(JSON.parse(content));
    return NextResponse.json({
      ok: true,
      matches: ranked,
      advisory,
      modelUsed: env.groqModel,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { ok: false, error: error.issues[0]?.message ?? "Invalid input." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : "Pre-Flight check failed.",
      },
      { status: 500 }
    );
  }
}
