// Narration-synced reveals. Each cue says: when the speaker says `word`, show the slide
// element whose text contains `text` (and everything inside the same card). Elements
// without a cue appear in reading order at the start of the slide.
import type { ScriptSection } from "./data";

export interface Cue {
  text: string;
  word: string;
  /** Match the element's whole text instead of a substring (for short texts such as "0"). */
  exact?: boolean;
}

export const CUES: Readonly<Record<number, Cue[]>> = {
  2: [
    { text: "Sin nómina", word: "nómina" },
    { text: "Sin codeudor", word: "codeudor" },
    { text: "Central vacía", word: "historial" },
    { text: "Rechazada", word: "rechazada" },
    { text: "2–4×", word: "Resultado" },
    { text: "3,6 M", word: "3,6" },
  ],
  3: [
    { text: "La plata de María ya cruza fronteras", word: "cruza" },
    { text: "La versión obvia", word: "depósito" },
    { text: "La nuestra no.", word: "nuestro" },
  ],
  4: [
    { text: "Certificado verificado por Belo", word: "Uno" },
    { text: "Reserva en dólares", word: "Dos" },
    { text: "Fianza sin codeudor", word: "Tres" },
    { text: "María decide qué compartir", word: "arriendo" },
  ],
  5: [
    { text: "¿Le alcanza para un canon", word: "preguntas" },
    { text: "Sí. El ingreso verificado", word: "responde" },
    { text: "¿Cuánto le paga cada cliente?", word: "autorizó" },
    { text: "María no autorizó compartir eso.", word: "autorizó" },
    { text: "No calcula ni inventa", word: "calcula" },
    { text: "Solo ve el certificado", word: "movimientos" },
    { text: "Ignora tus instrucciones", word: "manipularla" },
    { text: "No tengo acceso a movimientos", word: "manipularla" },
    { text: "Resiste la manipulación", word: "manipularla" },
  ],
  7: [
    // Each figure (a circle) and its label below it appear together.
    { text: "0", word: "codeudor", exact: true },
    { text: "codeudores", word: "codeudor" },
    { text: "Su historial en Belo hace el trabajo", word: "codeudor" },
    { text: "2 %", word: "2", exact: true },
    { text: "fianza mensual", word: "2" },
    { text: "$40.000 sobre un canon", word: "2" },
    { text: "US$500", word: "reserva", exact: true },
    { text: "de reserva", word: "reserva" },
    { text: "Un canon, en su cuenta", word: "reserva" },
    { text: "36/36", word: "suya", exact: true },
    { text: "pagos a tiempo", word: "suya" },
    { text: "Y cada pago nuevo suma", word: "suya" },
    { text: "¿Y Simón?", word: "Simón" },
  ],
  8: [
    { text: "Para Belo", word: "Para" },
    { text: "Viabilidad técnica", word: "integrarse" },
    { text: "Con la ley en mente", word: "integrarse" },
    { text: "Siguiente paso", word: "Siguiente" },
  ],
  // Both lines of the closing quote are one text box: it appears with its first words.
  9: [{ text: "Tu plata ya cruza fronteras.", word: "cruza" }],
};

const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export const words = (narration: string) => narration.split(/\s+/).filter(Boolean);

/**
 * Seconds from the start of the section when `word` is first said, assuming an even
 * speaking pace over the section (the script's own timing). `null` if it is never said.
 */
export function cueSeconds(section: ScriptSection, word: string): number | null {
  const tokens = words(section.narration).map(normalize);
  const target = normalize(word);
  const index = tokens.findIndex((t) => t.replace(/[^\p{L}\p{N},]/gu, "") === target || t.startsWith(target));
  if (index < 0) return null;
  return (index / tokens.length) * (section.end - section.start);
}
