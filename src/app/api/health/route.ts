import { NextResponse } from "next/server";
import { getServerEnvStatus } from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    ok: true,
    integrations: getServerEnvStatus(),
    timestamp: new Date().toISOString(),
  });
}
