import React, { useMemo } from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { cueSeconds, CUES } from "./cues";
import { deck, elementText, type ScriptSection, type ShapeElement, type Slide as SlideData, type SlideElement } from "./data";

const FONT = "Arial, Helvetica, sans-serif";
// Text boxes may stick out a few pixels from the card they sit on.
const TOLERANCE_PX = 12;
// Wider shapes are slide backgrounds, not cards.
const FULL_WIDTH_PX = 1880;
const contains = (outer: SlideElement, inner: SlideElement) =>
  outer !== inner &&
  inner.x >= outer.x - TOLERANCE_PX &&
  inner.y >= outer.y - TOLERANCE_PX &&
  inner.x + inner.w <= outer.x + outer.w + TOLERANCE_PX &&
  inner.y + inner.h <= outer.y + outer.h + TOLERANCE_PX;
const isContainer = (e: SlideElement): e is ShapeElement => e.type === "shape" && (e.fill !== null || e.line !== null) && e.w * e.h > 6000;

/** A cue fires a little before its word, so the eye lands on it as it is said. */
const CUE_LEAD_SECONDS = 0.6;
/** Every cued element stays on screen at least this long before the slide ends. */
const MIN_ON_SCREEN_SECONDS = 3;

/** Seconds into the slide when each element appears: on its narration cue, or in reading order. */
function revealTimes(slide: SlideData, section: ScriptSection): number[] {
  const { elements } = slide;
  const times = elements.map(() => Number.POSITIVE_INFINITY);
  const containersOf = (e: SlideElement) => elements.filter((c) => isContainer(c) && c.w < FULL_WIDTH_PX && contains(c, e));
  // The card that holds an element: its smallest container.
  const cardOf = (e: SlideElement) => containersOf(e).sort((a, b) => a.w * a.h - b.w * b.h)[0] ?? null;
  const latest = section.end - section.start - MIN_ON_SCREEN_SECONDS;

  for (const cue of CUES[slide.index] ?? []) {
    const said = cueSeconds(section, cue.word);
    const target = elements.find((e) => (cue.exact ? elementText(e).trim() === cue.text : elementText(e).includes(cue.text)));
    if (said === null || !target) continue;
    const at = Math.max(0, Math.min(said - CUE_LEAD_SECONDS, latest));
    // The whole card appears with its cue: the card under the text's center, and everything inside it.
    const cx = target.x + target.w / 2;
    const cy = target.y + target.h / 2;
    const under = elements
      .filter((c) => c !== target && isContainer(c) && c.w < FULL_WIDTH_PX && cx >= c.x && cx <= c.x + c.w && cy >= c.y && cy <= c.y + c.h)
      .sort((a, b) => a.w * a.h - b.w * b.h)[0];
    const card = cardOf(target) ?? under ?? target;
    elements.forEach((e, i) => {
      if (e === card || contains(card, e)) times[i] = Math.min(times[i], at);
    });
  }

  // Everything else: reading order (rows of 40 px, then left to right), quickly; but never
  // before a cued card that contains it.
  const rest = elements.map((_, i) => i).filter((i) => !Number.isFinite(times[i]));
  rest.sort((a, b) => Math.round(elements[a].y / 40) - Math.round(elements[b].y / 40) || elements[a].x - elements[b].x);
  const cued = times.map((t) => Number.isFinite(t));
  const midY = (e: SlideElement) => e.y + e.h / 2;
  rest.forEach((i, rank) => {
    const e = elements[i];
    const cuedHolders = containersOf(e).map((c) => times[elements.indexOf(c)]).filter(Number.isFinite);
    // A connector (an arrow between cards) waits for the next cued card on its row.
    const nextOnRow = elements
      .map((o, j) => ({ o, j }))
      .filter(({ o, j }) => cued[j] && o.x > e.x + e.w - 1 && o.x - (e.x + e.w) < 160 && Math.abs(midY(o) - midY(e)) < 120)
      .map(({ j }) => times[j]);
    const base = Math.min(0.2 + rank * 0.12, 2.6);
    times[i] = cuedHolders.length > 0 ? Math.max(...cuedHolders) : e.w < 120 && nextOnRow.length > 0 ? Math.min(...nextOnRow) : base;
  });
  return times;
}

function ShapeView({ element }: { element: ShapeElement }) {
  const { fill, line, text } = element;
  const justify = text?.anchor === "ctr" ? "center" : text?.anchor === "b" ? "flex-end" : "flex-start";
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        boxSizing: "border-box",
        background: fill ? hexA(fill.hex, fill.alpha) : undefined,
        border: line ? `${Math.max(1, line.widthPx)}px solid ${hexA(line.hex, line.alpha)}` : undefined,
        borderRadius: element.geom === "ellipse" ? "50%" : element.radiusPx,
        display: "flex",
        flexDirection: "column",
        justifyContent: justify,
        padding: text ? `${text.insets.t}px ${text.insets.r}px ${text.insets.b}px ${text.insets.l}px` : 0,
        fontFamily: FONT,
      }}
    >
      {text?.paragraphs.map((p, i) => (
        <div
          key={i}
          style={{
            textAlign: p.align === "ctr" ? "center" : p.align === "r" ? "right" : "left",
            marginBottom: p.spaceAfterPx,
            paddingLeft: p.indentPx,
            lineHeight: 1.18,
          }}
        >
          {p.bullet && <span style={{ color: p.runs[0]?.color, marginRight: 10, fontSize: p.runs[0]?.sizePx }}>{p.bullet}</span>}
          {p.runs.map((r, j) => (
            <span
              key={j}
              style={{ fontSize: r.sizePx, fontWeight: r.bold ? 700 : 400, fontStyle: r.italic ? "italic" : "normal", color: r.color, letterSpacing: r.letterSpacingPx }}
            >
              {r.text}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

const hexA = (hex: string, alpha: number) => {
  if (alpha >= 1) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

/**
 * One PPTX slide, element by element at its original position, scaled into the area above
 * the caption band. Elements fade and rise in on their narration cue.
 */
export const Slide: React.FC<{ index: number; scale?: number }> = ({ index, scale = 0.9 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const slide = deck.slides[index - 1];
  const section = deck.script.find((s) => s.slide === index)!;
  const times = useMemo(() => revealTimes(slide, section), [slide, section]);
  const offsetX = (deck.width * (1 - scale)) / 2;

  return (
    <AbsoluteFill style={{ background: slide.background }}>
      <div style={{ position: "absolute", left: offsetX, top: 14, width: deck.width, height: deck.height, transform: `scale(${scale})`, transformOrigin: "top left" }}>
        {slide.elements.map((element, i) => {
          const start = Math.round(times[i] * fps);
          const progress = spring({ frame: frame - start, fps, config: { damping: 200 }, durationInFrames: 18 });
          const cued = times[i] > 2.7;
          const pop = cued ? interpolate(frame - start, [0, 9, 20], [0.96, 1.03, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: element.x,
                top: element.y,
                width: element.w,
                height: element.h,
                opacity: progress,
                transform: `translateY(${(1 - progress) * 22}px) scale(${pop})`,
              }}
            >
              {element.type === "image" ? (
                <Img src={staticFile(element.src)} style={{ width: "100%", height: "100%", objectFit: "fill" }} />
              ) : (
                <ShapeView element={element} />
              )}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
