// Stub: delegará a lib/certificate.ts cuando el issue #8 lo implemente
import { NextResponse } from "next/server";
import { mockApi } from "@/lib/mocks/api";
import type { CertificateCreateRequest, ApiError } from "@/lib/types";

export async function POST(request: Request) {
  const body: CertificateCreateRequest = await request.json();
  if (!body.personId || !body.scope?.length) {
    const err: ApiError = { error: { code: "invalid_request", message: "personId y scope son requeridos." } };
    return NextResponse.json(err, { status: 400 });
  }
  try {
    const result = mockApi.createCertificate(body);
    return NextResponse.json(result, { status: 201 });
  } catch {
    const err: ApiError = { error: { code: "not_found", message: "Persona simulada no encontrada." } };
    return NextResponse.json(err, { status: 404 });
  }
}
