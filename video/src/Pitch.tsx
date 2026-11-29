import React from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, ConceptNotice, narrationCaptions } from "./Captions";
import { deck, FPS } from "./data";
import { DemoScene, type DemoProps } from "./DemoScene";
import { Slide } from "./Slide";

/** Frames that consecutive scenes overlap in a crossfade. */
export const CROSSFADE = 12;

const Fade: React.FC<{ children: React.ReactNode; first: boolean }> = ({ children, first }) => {
  const frame = useCurrentFrame();
  const opacity = first ? 1 : interpolate(frame, [0, CROSSFADE], [0, 1], { extrapolateRight: "clamp" });
  const lift = first ? 0 : interpolate(frame, [0, CROSSFADE], [12, 0], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity, transform: `translateY(${lift}px)` }}>
      {children}
    </AbsoluteFill>
  );
};

/**
 * The whole pitch, in the PPTX order and with the script's timing (docs/references/pitch).
 * Each scene starts CROSSFADE frames early and fades in over the previous one, so the total
 * stays exactly at the script's 3:00.
 */
export const Pitch: React.FC<DemoProps> = (demo) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#121212" }}>
      {deck.script.map((section, i) => {
        const from = Math.max(0, Math.round(section.start * fps) - (i === 0 ? 0 : CROSSFADE));
        const end = Math.round(section.end * fps);
        const duration = end - from;
        const isDemo = section.slide === 6;
        // Narration captions are timed from the section start, not from the crossfade.
        const offset = Math.round(section.start * fps) - from;
        return (
          <Sequence key={section.slide} from={from} durationInFrames={duration} name={`${section.slide}. ${section.title}`}>
            <Fade first={i === 0}>
              {isDemo ? (
                <Sequence from={offset} layout="none">
                  <DemoScene {...demo} seconds={section.end - section.start} />
                </Sequence>
              ) : (
                <>
                  <Sequence from={0} layout="none">
                    <Slide index={section.slide} />
                  </Sequence>
                  <Sequence from={offset} layout="none">
                    <Captions captions={narrationCaptions(section.narration, section.end - section.start, section.speaker)} />
                  </Sequence>
                </>
              )}
            </Fade>
          </Sequence>
        );
      })}
      <ConceptNotice />
    </AbsoluteFill>
  );
};

export const PITCH_FRAMES = Math.round(deck.script.at(-1)!.end * FPS);
