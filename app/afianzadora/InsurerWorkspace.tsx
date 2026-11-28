"use client";

import { useState } from "react";
import { SurfaceCard } from "@/components/demo-ui";
import type { CertificateClaims } from "@/lib/types";
import CertificateVerifier from "./CertificateVerifier";
import VerifierChat from "./VerifierChat";

/** Shares the open certificate between the verifier and the chat, which is active only while it is valid. */
export default function InsurerWorkspace() {
  const [claims, setClaims] = useState<CertificateClaims | null>(null);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]">
      <SurfaceCard className="space-y-6"><CertificateVerifier onVerified={setClaims} /></SurfaceCard>
      <aside className="space-y-5">
        <SurfaceCard>
          {/* A new certificate starts a new conversation. */}
          <VerifierChat key={claims?.jti ?? "closed"} certificate={claims ? { jti: claims.jti, holderName: claims.name } : null} />
        </SurfaceCard>
        <SurfaceCard><h2 className="text-lg font-semibold">Emitir fianza</h2><p className="mt-2 text-sm leading-6 text-[#42574c]">Disponible después de verificar el certificado y la reserva simulada.</p></SurfaceCard>
      </aside>
    </div>
  );
}
