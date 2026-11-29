import { notFound } from "next/navigation";

/** Who is using the mobile app: identity and links. Metrics and amounts always come from the API. */
export interface PersonaProfile {
  /** Id of the simulated person in lib/data/source.ts; also the URL segment (`/maria`, `/simon`). */
  personId: "maria" | "simon";
  name: string;
  /** Fictional belotag shown under the greeting. */
  belotag: string;
  initials: string;
}

export const PERSONA_PROFILES: Readonly<Record<PersonaProfile["personId"], PersonaProfile>> = {
  maria: { personId: "maria", name: "María", belotag: "$mariadisena", initials: "MD" },
  simon: { personId: "simon", name: "Simón", belotag: "$simonmejia", initials: "SM" },
};

export function isPersonaId(value: string): value is PersonaProfile["personId"] {
  return Object.hasOwn(PERSONA_PROFILES, value);
}

/** Profile for the `[persona]` segment, or the 404 page for anyone else. */
export async function personaFrom(params: Promise<{ persona: string }>): Promise<PersonaProfile> {
  const { persona } = await params;
  if (!isPersonaId(persona)) notFound();
  return PERSONA_PROFILES[persona];
}

/** `/maria`, `/maria/reserva`… for the given profile. */
export function personaPath(profile: Pick<PersonaProfile, "personId">, path = ""): string {
  return `/${profile.personId}${path}`;
}
