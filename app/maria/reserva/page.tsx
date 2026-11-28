import { ErrorNotice, MariaScreen } from "@/components/demo-ui";
import { getReserveOverview } from "@/lib/simulation-service";
import ReserveFlow from "./ReserveFlow";

// Rendered per request: the reserve changes during the demo.
export const dynamic = "force-dynamic";

const PERSON_ID = "maria";

export default async function ReservePage() {
  const overview = await getReserveOverview(PERSON_ID);
  return (
    <MariaScreen title="Reserva">
      {"error" in overview
        ? <ErrorNotice>No se pudo cargar tu reserva: {overview.error.message}</ErrorNotice>
        : <ReserveFlow overview={overview} personId={PERSON_ID} />}
    </MariaScreen>
  );
}
