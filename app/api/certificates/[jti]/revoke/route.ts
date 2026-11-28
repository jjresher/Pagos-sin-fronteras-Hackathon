// Stub: delegará a lib/certificate.ts cuando el issue #8 lo implemente
import { NextResponse } from "next/server";
import { mockApi } from "@/lib/mocks/api";

export async function POST(_request: Request, context: { params: Promise<{ jti: string }> }) {
  const { jti } = await context.params;
  const result = mockApi.revokeCertificate(jti);
  return NextResponse.json(result, { status: 200 });
}
