// Typed view of src/slides.generated.json, which `npm run extract` builds from the PPTX
// and the script in docs/references/pitch/. Never edit the JSON by hand.
import generated from "./slides.generated.json";

export interface Run {
  text: string;
  sizePx: number;
  bold: boolean;
  italic: boolean;
  letterSpacingPx: number;
  color: string;
}

export interface Paragraph {
  align: "l" | "ctr" | "r" | string;
  spaceAfterPx: number;
  bullet: string | null;
  indentPx: number;
  runs: Run[];
}

export interface Fill {
  hex: string;
  alpha: number;
}

interface Box {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ShapeElement extends Box {
  type: "shape";
  geom: "rect" | "roundRect" | "ellipse" | string;
  radiusPx: number;
  fill: Fill | null;
  line: (Fill & { widthPx: number }) | null;
  text: {
    anchor: "t" | "ctr" | "b" | string;
    insets: { l: number; t: number; r: number; b: number };
    paragraphs: Paragraph[];
  } | null;
}

export interface ImageElement extends Box {
  type: "image";
  src: string;
}

export type SlideElement = ShapeElement | ImageElement;

export interface Slide {
  index: number;
  background: string;
  notes: string;
  elements: SlideElement[];
}

export interface ScriptSection {
  slide: number;
  title: string;
  /** Seconds from the start of the video, from the script's "_0:08–0:30 · …_" line. */
  start: number;
  end: number;
  speaker: string;
  note: string | null;
  narration: string;
}

export const deck = generated as unknown as {
  width: number;
  height: number;
  scheme: Record<string, string>;
  script: ScriptSection[];
  slides: Slide[];
};

export const FPS = 30;
export const TOTAL_SECONDS = 180;

export const elementText = (element: SlideElement): string =>
  element.type === "shape" && element.text ? element.text.paragraphs.map((p) => p.runs.map((r) => r.text).join("")).join(" ") : "";
