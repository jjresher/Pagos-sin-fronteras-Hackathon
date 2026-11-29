import React from "react";
import { AbsoluteFill, getStaticFiles, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, type Caption } from "./Captions";
import { Slide } from "./Slide";

export const DEMO_VIDEO = "demo/demo-slide6.webm";
export const DEMO_TIMELINE = "demo/demo-slide6.json";
/** Seconds of slide 6 itself (title and the five steps) before the recording starts. */
export const DEMO_INTRO_SECONDS = 5;

export type DemoMarker = {
  t: number;
  id: string;
  caption: string;
};

// A type alias, not an interface: Remotion's composition props must be an indexable record.
export type DemoProps = {
  /** Markers recorded by video/recording/demo.record.ts, in seconds of the recording. */
  markers: DemoMarker[];
  /** Recording length in seconds; 0 when it has not been recorded yet. */
  videoSeconds: number;
};

/** Captions for the recording: each marker until the next one, shifted by the intro and the playback rate. */
export function demoCaptions(markers: DemoMarker[], videoSeconds: number, rate: number): Caption[] {
  return markers.map((m, i) => ({
    start: DEMO_INTRO_SECONDS + m.t / rate,
    end: DEMO_INTRO_SECONDS + (markers[i + 1]?.t ?? videoSeconds) / rate,
    text: m.caption,
  }));
}

/**
 * Slide 6: the slide appears for a few seconds and then gives way to the real recording of
 * the app (María and the insurer side by side, then Simón). If the recording runs longer
 * than the slot, it plays slightly faster (never more than 1.15×) instead of cutting steps.
 */
export const DemoScene: React.FC<DemoProps & { seconds: number }> = ({ markers, videoSeconds, seconds }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const slot = seconds - DEMO_INTRO_SECONDS;
  const rate = videoSeconds > slot ? Math.min(1.15, videoSeconds / slot) : 1;
  const hasVideo = videoSeconds > 0 && getStaticFiles().some((f) => f.name === DEMO_VIDEO);
  const introFrames = DEMO_INTRO_SECONDS * fps;
  const videoOpacity = interpolate(frame, [introFrames - 12, introFrames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill>
      <Slide index={6} />
      <Sequence from={introFrames - 12} layout="none">
        <AbsoluteFill style={{ background: "#121212", opacity: videoOpacity }}>
          {hasVideo ? (
            <OffthreadVideo
              src={staticFile(DEMO_VIDEO)}
              playbackRate={rate}
              muted
              // 16:9 above the caption band: 1680 × 945 px, centered.
              style={{ position: "absolute", left: 120, top: 0, width: 1680, height: 945, objectFit: "contain" }}
            />
          ) : (
            <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: "Arial", fontSize: 40 }}>
              Grabación de la demo pendiente: npm run video:record
            </AbsoluteFill>
          )}
          <div style={{ position: "absolute", left: 132, top: 26, padding: "6px 14px", borderRadius: 999, background: "#00FFB2", color: "#121212", fontFamily: "Arial", fontWeight: 700, fontSize: 20, letterSpacing: 2 }}>
            DEMO EN VIVO · APP REAL · DATOS SIMULADOS
          </div>
        </AbsoluteFill>
      </Sequence>
      <Captions captions={hasVideo ? demoCaptions(markers, videoSeconds, rate) : []} />
    </AbsoluteFill>
  );
};
