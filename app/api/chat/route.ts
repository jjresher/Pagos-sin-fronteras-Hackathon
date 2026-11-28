import { NextResponse } from "next/server";
import { modelFromEnv } from "@/lib/ai/client";
import { askVerifier } from "@/lib/ai/verifier";
import { isDemoMode, withDefaultDeps } from "@/lib/service";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const result = await withDefaultDeps((deps) => askVerifier(body, deps, { model: modelFromEnv(), demoMode: isDemoMode() }));
  return NextResponse.json(result.body, { status: result.status });
}
