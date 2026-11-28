import { NextResponse } from "next/server";
import { withDefaultDeps } from "@/lib/service";
import { issueBond } from "@/lib/simulation-service";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const result = await withDefaultDeps((deps) => issueBond(body, deps));
  return NextResponse.json(result.body, { status: result.status });
}
