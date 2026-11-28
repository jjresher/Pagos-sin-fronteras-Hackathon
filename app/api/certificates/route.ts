import { NextResponse } from "next/server";
import { createCertificate } from "@/lib/certificate-service";
import { withDefaultDeps } from "@/lib/service";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const result = await withDefaultDeps((deps) => createCertificate(body, deps));
  return NextResponse.json(result.body, { status: result.status });
}
