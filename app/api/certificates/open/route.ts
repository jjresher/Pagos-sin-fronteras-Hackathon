// Stub: delegará a lib/certificate.ts cuando el issue #8 lo implemente
import { NextResponse } from "next/server";
import { mockApi } from "@/lib/mocks/api";
import type { CertificateOpenRequest, ApiError } from "@/lib/types";

export async function POST(request: Request) {
  const body: CertificateOpenRequest = await request.json();
  if (!body.accessCode) {
    const err: ApiError = { error: { code: "invalid_request", message: "accessCode es requerido." } };
    return NextResponse.json(err, { status: 400 });
  }
  const result = mockApi.openCertificate(body);
  return NextResponse.json(result, { status: 200 });
}
