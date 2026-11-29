"use client";

import { useState } from "react";
import { SurfaceCard } from "@/components/demo-ui";
import type { CertificateClaims } from "@/lib/types";
import BondIssuer from "./BondIssuer";
import CertificateVerifier from "./CertificateVerifier";
import VerifierChat from "./VerifierChat";

/** Shares the open certificate with the chat and the bond, which are active only while it is valid. */
export default function InsurerWorkspace() {
  const [claims, setClaims] = useState<CertificateClaims | null>(null);
  const holder = claims ? { jti: claims.jti, holderName: claims.name } : null;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(380px,1fr)]">
      <SurfaceCard className="space-y-6"><CertificateVerifier onVerified={setClaims} /></SurfaceCard>
      <aside className="space-y-5">
        <SurfaceCard>
          {/* A new certificate starts a new conversation. */}
          <VerifierChat key={claims?.jti ?? "closed"} certificate={holder} />
        </SurfaceCard>
        <SurfaceCard>
          <BondIssuer key={claims?.jti ?? "closed"} certificate={holder} />
        </SurfaceCard>
      </aside>
    </div>
  );
}
