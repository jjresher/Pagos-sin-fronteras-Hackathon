import React from "react";
import { CalculateMetadataFunction, Composition, getStaticFiles, staticFile } from "remotion";
import { parseMedia } from "@remotion/media-parser";
import { FPS } from "./data";
import { DEMO_TIMELINE, DEMO_VIDEO, type DemoProps } from "./DemoScene";
import { Pitch, PITCH_FRAMES } from "./Pitch";

/** Loads the slide 6 recording's markers and length, if it has been recorded. */
const loadDemo: CalculateMetadataFunction<DemoProps> = async ({ props }) => {
  const files = getStaticFiles().map((f) => f.name);
  if (!files.includes(DEMO_VIDEO) || !files.includes(DEMO_TIMELINE)) return { props };
  const markers = await fetch(staticFile(DEMO_TIMELINE)).then((r) => r.json());
  const { durationInSeconds } = await parseMedia({ src: staticFile(DEMO_VIDEO), fields: { durationInSeconds: true }, acknowledgeRemotionLicense: true });
  return { props: { markers, videoSeconds: durationInSeconds ?? 0 } };
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Pitch"
    component={Pitch}
    durationInFrames={PITCH_FRAMES}
    fps={FPS}
    width={1920}
    height={1080}
    defaultProps={{ markers: [], videoSeconds: 0 }}
    calculateMetadata={loadDemo}
  />
);
