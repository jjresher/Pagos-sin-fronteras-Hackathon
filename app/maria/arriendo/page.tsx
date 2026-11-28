import { ErrorNotice, MariaScreen } from "@/components/demo-ui";
import { getRentOverview } from "@/lib/simulation-service";
import RentFlow from "./RentFlow";

// Rendered per request: paying rent changes the next installment and the history.
export const dynamic = "force-dynamic";

const PERSON_ID = "maria";

export default async function RentPage() {
  const overview = await getRentOverview(PERSON_ID);
  return (
    <MariaScreen title="Pagar arriendo">
      {"error" in overview
        ? <ErrorNotice>No se pudo cargar tu arriendo: {overview.error.message}</ErrorNotice>
        : <RentFlow overview={overview} personId={PERSON_ID} />}
    </MariaScreen>
  );
}
