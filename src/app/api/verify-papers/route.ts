import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyLiterature } from "@/lib/literature/verify-papers";

const VerifyPapersRequestSchema = z.object({
  queries: z.array(z.string().min(2)).min(1).max(4),
  title: z.string().min(2),
  hypothesis: z.string().min(2),
  rootCause: z.string().min(2),
  tags: z.array(z.string()).default([]),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const input = VerifyPapersRequestSchema.parse(body);

    const { papers, stats } = await verifyLiterature(input);

    return NextResponse.json({
      ok: true,
      papers,
      stats,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { ok: false, error: error.issues[0]?.message ?? "Invalid request." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Literature verification failed.",
      },
      { status: 500 }
    );
  }
}
