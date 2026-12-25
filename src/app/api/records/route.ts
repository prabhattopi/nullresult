import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/storage/supabase-client";
import { NullResultRecordSchema, type NullResultRecord } from "@/types/nullresult";

interface NullResultRow {
  record_json: NullResultRecord;
}

export async function GET() {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      synced: false,
      reason: "Supabase env variables missing.",
      records: [],
    });
  }

  try {
    const { data, error } = await supabase
      .from("null_results")
      .select("record_json")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json({
        ok: true,
        synced: false,
        reason: error.message.includes("relation") || error.message.includes("schema cache")
          ? "Table public.null_results not found yet. Run supabase/schema.sql in Supabase SQL Editor."
          : error.message,
        records: [],
      });
    }

    const rows = (data ?? []) as NullResultRow[];
    return NextResponse.json({
      ok: true,
      synced: true,
      records: rows.map((row) => row.record_json),
    });
  } catch (err) {
    return NextResponse.json({
      ok: true,
      synced: false,
      reason: err instanceof Error ? err.message : "Supabase query failed.",
      records: [],
    });
  }
}

export async function POST(request: Request) {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, synced: false, error: "Supabase env variables missing." },
      { status: 503 }
    );
  }

  try {
    const body: unknown = await request.json();
    const record = NullResultRecordSchema.parse(body);

    const { error } = await supabase.from("null_results").upsert(
      {
        id: record.id,
        sha256: record.sha256,
        title: record.title,
        domain: record.domain,
        verdict: record.reviewer.verdict,
        rigor_score: Math.round(record.reviewer.rigorScore),
        severity_score: Math.round(record.severityScore),
        author_name: record.authorName,
        source_type: record.sourceType,
        record_json: record,
      },
      { onConflict: "sha256" }
    );

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          synced: false,
          error:
            error.message.includes("relation") || error.message.includes("schema cache")
              ? "Run supabase/schema.sql in your Supabase SQL Editor first to create public.null_results."
              : error.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, synced: true, id: record.id });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        synced: false,
        error: err instanceof Error ? err.message : "Failed to save record.",
      },
      { status: 400 }
    );
  }
}
