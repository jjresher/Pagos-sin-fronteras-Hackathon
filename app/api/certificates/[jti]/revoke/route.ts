import { NextResponse } from "next/server";
import { revokeCertificate } from "@/lib/certificate-service";
import { withDefaultDeps } from "@/lib/service";

export async function POST(_request: Request, context: { params: Promise<{ jti: string }> }) {
  const { jti } = await context.params;
  const result = await withDefaultDeps((deps) => revokeCertificate(jti, deps));
  return NextResponse.json(result.body, { status: result.status });
}
