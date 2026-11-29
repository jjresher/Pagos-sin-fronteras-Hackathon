import { ErrorNotice, PersonaScreen } from "@/components/demo-ui";
import { getReserveOverview } from "@/lib/simulation-service";
import { personaFrom } from "../profiles";
import ReserveFlow from "./ReserveFlow";

// Rendered per request: the reserve changes during the demo.
export const dynamic = "force-dynamic";

export default async function ReservePage({ params }: { params: Promise<{ persona: string }> }) {
  const profile = await personaFrom(params);
  const overview = await getReserveOverview(profile.personId);
  return (
    <PersonaScreen title="Reserva" backHref={`/${profile.personId}/huella`}>
      {"error" in overview
        ? <ErrorNotice>No se pudo cargar tu reserva: {overview.error.message}</ErrorNotice>
        : <ReserveFlow overview={overview} personId={profile.personId} />}
    </PersonaScreen>
  );
}
