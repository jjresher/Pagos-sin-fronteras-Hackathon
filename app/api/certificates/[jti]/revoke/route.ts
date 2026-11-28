import { NextResponse } from "next/server";
import { revokeCertificate, withDefaultDeps } from "@/lib/certificate-service";

export async function POST(_request: Request, context: { params: Promise<{ jti: string }> }) {
  const { jti } = await context.params;
  const result = await withDefaultDeps((deps) => revokeCertificate(jti, deps));
  return NextResponse.json(result.body, { status: result.status });
}
