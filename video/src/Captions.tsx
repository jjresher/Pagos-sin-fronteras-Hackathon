import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { words } from "./cues";

export interface Caption {
  /** Seconds from the start of the scene. */
  start: number;
  end: number;
  text: string;
  speaker?: string;
}

// Short enough to stay on one line at 34 px.
const MAX_WORDS = 10;

/** Splits narration into short captions at punctuation, timed by word count over `seconds`. */
export function narrationCaptions(narration: string, seconds: number, speaker?: string): Caption[] {
  const tokens = words(narration);
  const chunks: string[][] = [[]];
  for (const token of tokens) {
    const current = chunks.at(-1)!;
    current.push(token);
    const breaksHere = /[.:;!?]$/.test(token) || (/,$/.test(token) && current.length >= 5);
    if (breaksHere || current.length >= MAX_WORDS) chunks.push([]);
  }
  const filled = chunks.filter((c) => c.length > 0);
  let cursor = 0;
  return filled.map((chunk) => {
    const start = (cursor / tokens.length) * seconds;
    cursor += chunk.length;
    return { start, end: (cursor / tokens.length) * seconds, text: chunk.join(" "), speaker };
  });
}

export const CAPTION_TOP = 946;
const CAPTION_HEIGHT = 96;

/** Caption band under the slide: always legible, never over slide content. */
export const Captions: React.FC<{ captions: Caption[] }> = ({ captions }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const current = captions.find((c) => t >= c.start && t < c.end);
  if (!current) return null;
  const local = frame - Math.round(current.start * fps);
  const opacity = interpolate(local, [0, 5], [0, 1], { extrapolateRight: "clamp" });
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: CAPTION_TOP,
        height: CAPTION_HEIGHT,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 220px",
        fontFamily: "Arial, Helvetica, sans-serif",
      }}
    >
      <div
        style={{
          opacity,
          maxWidth: 1480,
          background: "rgba(10, 10, 10, 0.82)",
          color: "#FFFFFF",
          fontSize: 34,
          lineHeight: 1.25,
          fontWeight: 600,
          padding: "12px 28px",
          borderRadius: 14,
          textAlign: "center",
        }}
      >
        {current.text}
      </div>
    </div>
  );
};

/** Fixed notice on every scene (AGENTS.md: concept and simulated data). */
export const ConceptNotice: React.FC = () => (
  <div
    style={{
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 10,
      textAlign: "center",
      fontFamily: "Arial, Helvetica, sans-serif",
      fontSize: 18,
      color: "rgba(255,255,255,0.78)",
      textShadow: "0 1px 2px rgba(0,0,0,0.6)",
    }}
  >
    Concepto para Belo · Hackathon 30X · datos simulados
  </div>
);
