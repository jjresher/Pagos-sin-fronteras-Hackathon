// Reads docs/references/pitch/Fianza_Belo_Pitch.pptx (the source of truth for the video)
// and writes src/slides.generated.json plus the slide images in public/pptx/.
// The PPTX is generated with plain shapes (rect, roundRect, ellipse), text boxes and
// pictures, so a small parser keeps every position, color and text editable in React.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { unzipSync, strFromU8 } from "fflate";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const PPTX = join(root, "..", "docs", "references", "pitch", "Fianza_Belo_Pitch.pptx");
const SCRIPT_MD = join(root, "..", "docs", "references", "pitch", "Guion_Pitch_Fianza_Belo.md");
const OUT_JSON = join(root, "src", "slides.generated.json");
const OUT_MEDIA = join(root, "public", "pptx");

const files = unzipSync(readFileSync(PPTX));
const text = (path) => strFromU8(files[path]);

const decode = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

// Theme colors and the master's color map (bg1 → lt1, tx1 → dk1, …).
const theme = text("ppt/theme/theme1.xml");
const scheme = {};
for (const [, name, body] of theme.matchAll(/<a:(dk1|lt1|dk2|lt2|accent\d|hlink|folHlink)>(.*?)<\/a:\1>/gs)) {
  const rgb = body.match(/(?:srgbClr val|lastClr)="([0-9A-Fa-f]{6})"/);
  if (rgb) scheme[name] = `#${rgb[1].toUpperCase()}`;
}
const clrMap = Object.fromEntries(
  [...text("ppt/slideMasters/slideMaster1.xml").match(/<p:clrMap ([^>]*)\/>/)[1].matchAll(/(\w+)="(\w+)"/g)].map((m) => [m[1], m[2]]),
);
const schemeColor = (name) => scheme[clrMap[name] ?? name] ?? scheme[name];

/** First solid color inside an XML fragment, with its alpha (0–1). */
function color(fragment) {
  if (!fragment) return null;
  const m = fragment.match(/<a:(srgbClr|schemeClr) val="(\w+)"\s*(\/>|>(.*?)<\/a:\1>)/s);
  if (!m) return null;
  const hex = m[1] === "srgbClr" ? `#${m[2].toUpperCase()}` : schemeColor(m[2]);
  const alpha = m[4]?.match(/<a:alpha val="(\d+)"/);
  return { hex, alpha: alpha ? Number(alpha[1]) / 100000 : 1 };
}

const EMU_PER_PX = 12192000 / 1920; // slide width → 1920 px
const px = (emu) => Math.round((Number(emu) / EMU_PER_PX) * 100) / 100;
const PT_TO_PX = 2; // 13.333 in → 1920 px is 144 px/in, so 1 pt = 2 px

function relsOf(path) {
  const relPath = path.replace(/([^/]+)$/, "_rels/$1.rels");
  const rels = {};
  for (const m of text(relPath).matchAll(/<Relationship [^>]*Id="(\w+)"[^>]*Target="([^"]+)"/g)) rels[m[1]] = m[2];
  return rels;
}

function background(slidePath) {
  const own = text(slidePath).match(/<p:bg>(.*?)<\/p:bg>/s);
  if (own) return color(own[1])?.hex;
  const layout = relsOf(slidePath);
  const layoutTarget = Object.values(layout).find((t) => t.includes("slideLayout"));
  const layoutXml = text(join("ppt/slides", layoutTarget).replace(/\\/g, "/").replace(/ppt\/slides\/\.\.\//, "ppt/"));
  const bg = layoutXml.match(/<p:bg>(.*?)<\/p:bg>/s);
  return color(bg?.[1])?.hex ?? schemeColor("bg1");
}

function paragraphs(txBody) {
  const result = [];
  for (const [, p] of txBody.matchAll(/<a:p>(.*?)<\/a:p>/gs)) {
    const pPr = p.match(/<a:pPr([^>]*)>(.*?)<\/a:pPr>|<a:pPr([^>]*)\/>/s);
    const pAttrs = pPr?.[1] ?? pPr?.[3] ?? "";
    const pBody = pPr?.[2] ?? "";
    const runs = [];
    for (const [, rPrAttrs, rPrBody, t] of p.matchAll(/<a:r><a:rPr([^>]*?)(?:\/>|>(.*?)<\/a:rPr>)<a:t>([^<]*)<\/a:t><\/a:r>/gs)) {
      const attr = (name) => rPrAttrs.match(new RegExp(`${name}="([^"]+)"`))?.[1];
      runs.push({
        text: decode(t),
        sizePx: attr("sz") ? (Number(attr("sz")) / 100) * PT_TO_PX : 18 * PT_TO_PX,
        bold: attr("b") === "1",
        italic: attr("i") === "1",
        letterSpacingPx: attr("spc") ? (Number(attr("spc")) / 100) * PT_TO_PX : 0,
        color: color(rPrBody)?.hex ?? schemeColor("tx1"),
      });
    }
    const spcAft = pBody.match(/<a:spcAft><a:spcPts val="(\d+)"/);
    const bullet = pBody.match(/<a:buChar char="([^"]+)"/);
    result.push({
      align: pAttrs.match(/algn="(\w+)"/)?.[1] ?? "l",
      spaceAfterPx: spcAft ? (Number(spcAft[1]) / 100) * PT_TO_PX : 0,
      bullet: bullet ? decode(bullet[1]) : null,
      indentPx: pAttrs.match(/marL="(\d+)"/) ? px(pAttrs.match(/marL="(\d+)"/)[1]) : 0,
      runs,
    });
  }
  return result.filter((p) => p.runs.length > 0);
}

function elements(slidePath) {
  const xml = text(slidePath);
  const rels = relsOf(slidePath);
  const out = [];
  for (const [, kind, body] of xml.matchAll(/<p:(sp|pic)>(.*?)<\/p:\1>/gs)) {
    const off = body.match(/<a:off x="(-?\d+)" y="(-?\d+)"\/>/);
    const ext = body.match(/<a:ext cx="(\d+)" cy="(\d+)"\/>/);
    if (!off || !ext) continue;
    const box = { x: px(off[1]), y: px(off[2]), w: px(ext[1]), h: px(ext[2]) };
    const name = body.match(/<p:cNvPr id="\d+" name="([^"]*)"/)?.[1] ?? "";
    if (kind === "pic") {
      const target = rels[body.match(/r:embed="(\w+)"/)[1]];
      out.push({ type: "image", name, ...box, src: `pptx/${target.split("/").pop()}` });
      continue;
    }
    const spPr = body.match(/<p:spPr>(.*?)<\/p:spPr>/s)?.[1] ?? "";
    const geom = spPr.match(/prstGeom prst="(\w+)"/)?.[1] ?? "rect";
    const adj = spPr.match(/name="adj" fmla="val (\d+)"/);
    const fillXml = spPr.includes("<a:noFill/>") ? null : spPr.match(/<a:solidFill>(.*?)<\/a:solidFill>/s)?.[1];
    const ln = spPr.match(/<a:ln(?: w="(\d+)")?>(.*?)<\/a:ln>/s);
    const lineColor = ln && !ln[2].includes("<a:noFill/>") ? color(ln[2]) : null;
    const txBody = body.match(/<p:txBody>(.*?)<\/p:txBody>/s)?.[1];
    const bodyPr = txBody?.match(/<a:bodyPr([^>]*)>/)?.[1] ?? "";
    const inset = (n, d) => (bodyPr.match(new RegExp(`${n}="(\\d+)"`)) ? px(bodyPr.match(new RegExp(`${n}="(\\d+)"`))[1]) : d);
    out.push({
      type: "shape",
      name,
      ...box,
      geom,
      // roundRect radius: adj (default 16667) × the shorter side, in 1/100000.
      radiusPx: geom === "roundRect" ? Math.round(((adj ? Number(adj[1]) : 16667) / 100000) * Math.min(box.w, box.h)) : 0,
      fill: color(fillXml),
      line: lineColor ? { ...lineColor, widthPx: px(ln[1] ?? 9525) } : null,
      text: txBody
        ? {
            anchor: bodyPr.match(/anchor="(\w+)"/)?.[1] ?? "t",
            insets: { l: inset("lIns", 9.6), t: inset("tIns", 4.8), r: inset("rIns", 9.6), b: inset("bIns", 4.8) },
            paragraphs: paragraphs(txBody),
          }
        : null,
    });
  }
  return out.filter((e) => e.type === "image" || e.fill || e.line || (e.text && e.text.paragraphs.length > 0));
}

function notes(index) {
  const path = `ppt/notesSlides/notesSlide${index}.xml`;
  if (!files[path]) return "";
  return [...text(path).matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => decode(m[1])).join(" ").trim();
}

const slidePaths = Object.keys(files)
  .filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p))
  .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));

const slides = slidePaths.map((path, i) => ({
  index: i + 1,
  background: background(path),
  notes: notes(i + 1),
  elements: elements(path),
}));

// Script sections: "## 6. Demo en vivo" + "_1:24–2:24 · Speaker · …_" + narration paragraphs.
const toSeconds = (mmss) => mmss.split(":").reduce((acc, part) => acc * 60 + Number(part), 0);
const script = [];
for (const block of readFileSync(SCRIPT_MD, "utf8").split(/^## /m).slice(1)) {
  const heading = block.match(/^(\d+)\. (.+)$/m);
  const timing = block.match(/^_(\d+:\d{2})[–-](\d+:\d{2}) · ([^·_]+?)(?: · ([^_]+))?_$/m);
  if (!heading || !timing) continue;
  const body = block.slice(block.indexOf(timing[0]) + timing[0].length).trim();
  script.push({
    slide: Number(heading[1]),
    title: heading[2].trim(),
    start: toSeconds(timing[1]),
    end: toSeconds(timing[2]),
    speaker: timing[3].trim(),
    note: timing[4]?.trim() ?? null,
    narration: body.replace(/\s+/g, " ").trim(),
  });
}
if (script.length !== slidePaths.length) throw new Error(`The script has ${script.length} timed sections and the PPTX ${slidePaths.length} slides`);

rmSync(OUT_MEDIA, { recursive: true, force: true });
mkdirSync(OUT_MEDIA, { recursive: true });
for (const [path, data] of Object.entries(files)) {
  if (path.startsWith("ppt/media/")) writeFileSync(join(OUT_MEDIA, path.split("/").pop()), data);
}
writeFileSync(OUT_JSON, `${JSON.stringify({ width: 1920, height: 1080, scheme, script, slides }, null, 2)}\n`);
console.log(`${slides.length} slides → ${OUT_JSON}`);
for (const s of slides) {
  const section = script.find((x) => x.slide === s.index);
  console.log(`  slide ${s.index}: ${s.elements.length} elements, bg ${s.background}, ${section.start}–${section.end} s · ${section.title}`);
}
