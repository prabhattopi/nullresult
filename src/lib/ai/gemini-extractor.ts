import { GoogleGenAI } from "@google/genai";
import { getServerEnv } from "@/lib/env";
import {
  AutopsyExtractionSchema,
  type AutopsyExtraction,
  type ParsedArtifact,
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

function buildExtractionPrompt(parsed: ParsedArtifact): string {
  return `You are a rigorous scientific forensics analyst for NullResult, an engine that turns failed experiments into structured, citable negative-result records.

Analyze the following parsed experiment artifact (${parsed.sourceType.toUpperCase()}) and extract its exact failure anatomy.

GROUNDING RULES:
- Base EVERY claim strictly on evidence inside the artifact. Do NOT fabricate numbers, metrics, papers, or DOIs.
- Distinguish clearly between the observed failure condition (what broke and by how much), the direct root cause, and the hidden confounder (silent variable / data / tokenization / split / baseline flaw).
- Keep every field concise, crisp, and technically exact (research-grade prose, no fluff).
- For searchQueries, write 3 concise academic paper search queries (4–8 words each) ideal for OpenAlex/arXiv to find papers that explain or contradict this failure.

PRE-EXTRACTED SIGNALS:
- Errors found: ${parsed.detectedErrors.length > 0 ? parsed.detectedErrors.join(" | ") : "None explicitly matched"}
- Metrics found: ${parsed.detectedMetrics.length > 0 ? parsed.detectedMetrics.join(" | ") : "None explicitly matched"}
- Libraries found: ${parsed.detectedLibraries.length > 0 ? parsed.detectedLibraries.join(", ") : "None explicitly matched"}

ARTIFACT TRANSCRIPT:
"""
${parsed.cleanTranscript}
"""

Return ONLY a valid JSON object matching this exact schema (no markdown, no explanation outside JSON):
{
  "title": "Concise paper-style negative result title (max 120 chars)",
  "domain": "Short field label, e.g. Low-Resource NLP, Medical Vision, Applied LLM / RAG, Time-Series ML",
  "tags": ["3 to 6 short technical tags"],
  "hypothesis": "Original testable hypothesis in 1-2 crisp sentences",
  "methodSummary": "Model, dataset size, and experimental setup in 1-2 sentences",
  "hyperparameters": [{"name": "param", "value": "value"}],
  "failureCondition": "Exact quantitative failure boundary (metrics/drop/error) observed",
  "rootCause": "Primary technical mechanism causing the failure",
  "hiddenConfounder": "Silent confounding variable, leakage, tokenizer issue, or missing control",
  "severityScore": 0-100 integer representing how costly/important this dead-end is for researchers to avoid,
  "reproducibilityChecks": ["2 to 5 concrete checks another lab must verify to reproduce this finding"],
  "safePivot": "Actionable recommended next direction supported by the failure evidence",
  "searchQueries": ["3 concise scholarly search queries for OpenAlex/arXiv"]
}`;
}

export interface GeminiExtractionResult {
  extraction: AutopsyExtraction;
  modelUsed: string;
  durationMs: number;
}

/**
 * Runs Stage 1 of the Dual-Model Autopsy using the official @google/genai SDK.
 * Falls back across configured free-tier Flash models only if a model endpoint errors.
 */
export async function runGeminiExtraction(
  parsed: ParsedArtifact
): Promise<GeminiExtractionResult> {
  const env = getServerEnv();
  if (!env.geminiApiKey) {
    throw new Error(
      "GEMINI_API_KEY is missing in .env.local. Add a free key from https://aistudio.google.com/apikey and restart the dev server."
    );
  }

  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
  const prompt = buildExtractionPrompt(parsed);

  const candidateModels = Array.from(
    new Set([env.geminiModel, "gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-2.5-flash"])
  );

  const start = Date.now();
  let lastError: unknown = null;

  for (const model of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      });

      const rawText = response.text;
      if (!rawText) {
        throw new Error(`Model ${model} returned an empty response.`);
      }

      const jsonValue: unknown = JSON.parse(stripJsonFences(rawText));
      const extraction = AutopsyExtractionSchema.parse(jsonValue);

      return {
        extraction,
        modelUsed: model,
        durationMs: Date.now() - start,
      };
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message.toLowerCase() : "";
      // Continue to fallback only on model-not-found / overload / rate limit errors
      const retryable =
        msg.includes("not found") ||
        msg.includes("404") ||
        msg.includes("429") ||
        msg.includes("quota") ||
        msg.includes("overloaded") ||
        msg.includes("unavailable") ||
        msg.includes("model");
      if (!retryable) {
        throw error;
      }
    }
  }

  throw new Error(
    `All Gemini models failed: ${lastError instanceof Error ? lastError.message : "Unknown error"}`
  );
}
