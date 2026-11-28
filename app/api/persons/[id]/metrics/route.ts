import { NextResponse } from "next/server";
import { getPerson, getTransactions } from "@/lib/data/source";
import { calculateMetrics } from "@/lib/metrics";
import { DEMO_AS_OF } from "@/lib/rules";
import type { ApiError, Metrics } from "@/lib/types";

export function getPersonMetrics(personId: string): Metrics | ApiError {
  if (!getPerson(personId)) return { error: { code: "person_not_found", message: "No existe esta persona simulada." } };
  return calculateMetrics(getTransactions(personId), DEMO_AS_OF);
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const result = getPersonMetrics(id);
  return NextResponse.json(result, { status: "error" in result ? 404 : 200 });
}
