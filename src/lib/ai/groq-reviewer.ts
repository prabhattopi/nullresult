import Groq from "groq-sdk";
import { getServerEnv } from "@/lib/env";
import {
  ReviewerCritiqueSchema,
  type AutopsyExtraction,
  type ParsedArtifact,
  type ReviewerCritique,
} from "@/types/nullresult";

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
  }
  return trimmed;
}

function buildReviewerPrompt(
  parsed: ParsedArtifact,
  extraction: AutopsyExtraction
): string {
  return `You are "Reviewer #2" — a brutally rigorous, fair peer reviewer auditing a negative-result claim before it is allowed into a citable Dead-End Knowledge Graph.

Your job is NOT to agree. Cross-examine the extracted failure anatomy against the raw artifact transcript and classify whether this is:
- "TRUE_DEAD_END": Real algorithmic, data-regime, or theoretical limitation worth warning other labs about.
- "METHODOLOGY_BUG": Likely caused by an implementation bug or broken code rather than a real hypothesis failure.
- "HYPERPARAM_ISSUE": Under-tuned/poorly configured setup; hypothesis cannot yet be rejected.
- "DATA_LEAKAGE": Shortcut features, split contamination, or hospital/site bias broke the evaluation.
- "INCONCLUSIVE": Missing baselines, controls, or statistical power to conclude anything.

Note: When an external test collapses specifically due to scanner markers or site shortcuts (classic Clever Hans effect), classify as "DATA_LEAKAGE" and explain clearly! Set isGenuineDeadEnd=true for TRUE_DEAD_END, and false otherwise (except note scientific warning value in summary).

STAGE-1 EXTRACTED ANATOMY:
${JSON.stringify(extraction, null, 2)}

RAW EVIDENCE EXCERPT (for cross-check):
"""
${parsed.cleanTranscript.slice(0, 6500)}
"""

Return ONLY a valid JSON object matching this exact schema:
{
  "verdict": "TRUE_DEAD_END" | "METHODOLOGY_BUG" | "HYPERPARAM_ISSUE" | "DATA_LEAKAGE" | "INCONCLUSIVE",
  "rigorScore": 0-100 integer measuring experimental rigor & control quality,
  "isGenuineDeadEnd": true or false,
  "headline": "One sharp Reviewer #2 verdict sentence (max 140 chars)",
  "redFlags": ["1 to 4 specific flaws, missing ablations, or threats to validity"],
  "blindSpots": ["1 to 3 unmeasured variables or alternative explanations"],
  "suggestedControls": ["2 to 4 concrete control experiments required to lock down this claim"],
  "summary": "2-3 sentences explaining the verdict scientifically and neutrally"
}`;
}

export interface GroqReviewResult {
  critique: ReviewerCritique;
  durationMs: number;
}

/**
 * Runs Stage 2 adversarial "Reviewer #2" cross-examination using Groq LPU inference.
 */
export async function runGroqReviewer(
  parsed: ParsedArtifact,
  extraction: AutopsyExtraction
): Promise<GroqReviewResult> {
  const env = getServerEnv();
  if (!env.groqApiKey) {
    throw new Error(
      "GROQ_API_KEY is missing in .env.local. Add a free key from https://console.groq.com/keys and restart the dev server."
    );
  }

  const groq = new Groq({ apiKey: env.groqApiKey });
  const prompt = buildReviewerPrompt(parsed, extraction);

  const candidateModels = Array.from(
    new Set([env.groqModel, "openai/gpt-oss-120b", "openai/gpt-oss-20b"])
  );

  const start = Date.now();
  let lastError: unknown = null;

  for (const model of candidateModels) {
    try {
      const completion = await groq.chat.completions.create({
        model,
        temperature: 0.15,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are Reviewer #2, a strict scientific peer reviewer. Output valid JSON only matching the requested schema.",
          },
          { role: "user", content: prompt },
        ],
      });

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error(`Groq model ${model} returned empty content.`);
      }

      const rawJson = JSON.parse(stripJsonFences(content)) as Record<
        string,
        unknown
      >;
      const critique = ReviewerCritiqueSchema.parse({
        ...rawJson,
        modelUsed: model,
      });

      return {
        critique,
        durationMs: Date.now() - start,
      };
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message.toLowerCase() : "";
      const retryable =
        msg.includes("not found") ||
        msg.includes("decommissioned") ||
        msg.includes("404") ||
        msg.includes("429") ||
        msg.includes("rate limit") ||
        msg.includes("model");
      if (!retryable) {
        throw error;
      }
    }
  }

  throw new Error(
    `All Groq Reviewer models failed: ${lastError instanceof Error ? lastError.message : "Unknown error"}`
  );
}
