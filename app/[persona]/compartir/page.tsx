import { personaFrom, personaPath } from "../profiles";
import ShareFlow from "./ShareFlow";

export default async function SharePage({ params }: { params: Promise<{ persona: string }> }) {
  const profile = await personaFrom(params);
  return <ShareFlow personId={profile.personId} backHref={personaPath(profile, "/huella")} />;
}
