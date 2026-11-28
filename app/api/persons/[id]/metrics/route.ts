import { NextResponse } from "next/server";
import { getPersonMetrics } from "@/lib/simulation-service";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const result = await getPersonMetrics(id);
  return NextResponse.json(result, { status: "error" in result ? 404 : 200 });
}
