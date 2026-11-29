import { ErrorNotice, PersonaScreen } from "@/components/demo-ui";
import { getRentOverview } from "@/lib/simulation-service";
import { personaFrom } from "../profiles";
import RentFlow from "./RentFlow";

// Rendered per request: paying rent changes the next installment and the history.
export const dynamic = "force-dynamic";

export default async function RentPage({ params }: { params: Promise<{ persona: string }> }) {
  const profile = await personaFrom(params);
  const overview = await getRentOverview(profile.personId);
  return (
    <PersonaScreen title="Pagar arriendo" backHref={`/${profile.personId}/huella`}>
      {"error" in overview
        ? <ErrorNotice>No se pudo cargar tu arriendo: {overview.error.message}</ErrorNotice>
        : <RentFlow overview={overview} personId={profile.personId} />}
    </PersonaScreen>
  );
}
