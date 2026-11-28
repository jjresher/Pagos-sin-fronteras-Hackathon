import { NextResponse } from "next/server";
import { withDefaultDeps } from "@/lib/service";
import { getReserve, updateReserve } from "@/lib/simulation-service";

type Context = { params: Promise<{ personId: string }> };

export async function GET(_request: Request, context: Context) {
  const { personId } = await context.params;
  const result = await withDefaultDeps((deps) => getReserve(personId, deps));
  return NextResponse.json(result.body, { status: result.status });
}

export async function POST(request: Request, context: Context) {
  const { personId } = await context.params;
  const body: unknown = await request.json().catch(() => null);
  const result = await withDefaultDeps((deps) => updateReserve(personId, body, deps));
  return NextResponse.json(result.body, { status: result.status });
}
