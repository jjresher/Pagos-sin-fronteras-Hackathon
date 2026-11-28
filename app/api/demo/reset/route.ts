import { NextResponse } from "next/server";
import { withDefaultDeps } from "@/lib/service";
import { resetDemo } from "@/lib/simulation-service";

export async function POST() {
  const result = await withDefaultDeps((deps) => resetDemo(deps));
  return NextResponse.json(result.body, { status: result.status });
}
