import { NextResponse } from "next/server";
import { z } from "zod";
import { parseExperimentArtifact } from "@/lib/parser";
import { buildPreprintId } from "@/lib/fingerprint";
import { runGeminiExtraction } from "@/lib/ai/gemini-extractor";
import { runGroqReviewer } from "@/lib/ai/groq-reviewer";
import type { NullResultRecord } from "@/types/nullresult";

const AutopsyRequestSchema = z.object({
  rawInput: z
    .string()
    .min(30, "Please provide at least 30 characters of experiment logs or notes."),
  fileName: z.string().nullable().optional(),
  authorName: z.string().max(80).optional(),
});

export async function POST(request: Request) {
  const totalStart = Date.now();

  try {
    const body: unknown = await request.json();
    const input = AutopsyRequestSchema.parse(body);

    // 1. Server-side deterministic parse + SHA-256 integrity stamp
    const parsed = await parseExperimentArtifact(
      input.rawInput,
      input.fileName ?? null
    );

    // 2. Stage 1: Primary structured failure extraction (Google Gemini)
    const {
      extraction,
      modelUsed: geminiModelUsed,
      durationMs: geminiMs,
    } = await runGeminiExtraction(parsed);

    // 3. Stage 2: Adversarial peer review (Groq Reviewer #2)
    const { critique, durationMs: groqMs } = await runGroqReviewer(
      parsed,
      extraction
    );

    const record: NullResultRecord = {
      ...extraction,
      id: buildPreprintId(parsed.sha256),
      sha256: parsed.sha256,
      sourceType: parsed.sourceType,
      rawSummary: `${parsed.detectedErrors.length} error signals · ${parsed.detectedMetrics.length} metrics · ${parsed.detectedLibraries.slice(0, 5).join(", ") || "general"}`,
      papers: [], // Populated live in Phase 4 (OpenAlex + arXiv + Semantic Scholar)
      reviewer: critique,
      createdAt: new Date().toISOString(),
      authorName: input.authorName?.trim() || "Anonymous Researcher",
      isSeeded: false,
      extractionModel: geminiModelUsed,
    };

    return NextResponse.json({
      ok: true,
      record,
      parsed,
      timings: {
        geminiMs,
        groqMs,
        totalMs: Date.now() - totalStart,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          ok: false,
          error: error.issues[0]?.message ?? "Invalid autopsy request payload.",
        },
        { status: 400 }
      );
    }

    const message =
      error instanceof Error ? error.message : "Unexpected autopsy engine error.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
