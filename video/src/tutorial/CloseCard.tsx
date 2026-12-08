import type React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { MONO, OVERLAY, SANS } from "../hero/theme";

/** The lines the close card recaps — the arc of one analysis, in order. */
const RECAP = [
  ["Characterise", "spectrum, spectrogram, loudness, pitch, tempo"],
  ["Frame", "set the analysis window, then step through candidates"],
  ["Prove", "check the seam on level, brightness and pitch"],
  ["Keep", "annotate the evidence, then export or save the project"],
];

/** The tutorial's closing card: what the film asked you to remember. */
export const CloseCard: React.FC<{ durationInFrames: number }> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(
    frame,
    [0, 14, durationInFrames - 16, durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  return (
    <AbsoluteFill
      style={{ backgroundColor: "#0B0914", color: OVERLAY.ink, fontFamily: SANS, opacity }}
    >
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(80% 70% at 80% 12%, rgba(192, 132, 252, 0.16) 0%, rgba(192, 132, 252, 0) 60%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 150,
          display: "flex",
          flexDirection: "column",
          gap: 12,
          maxWidth: 1180,
        }}
      >
        <div
          style={{
            fontFamily: MONO,
            fontSize: 15,
            letterSpacing: "0.22em",
            color: OVERLAY.accent,
            textTransform: "uppercase",
            marginBottom: 18,
          }}
        >
          Hey Listen · video tutorial
        </div>
        <div style={{ fontSize: 54, lineHeight: 1.06, fontWeight: 660, letterSpacing: "-0.02em" }}>
          That is one complete pass.
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 40 }}>
          {RECAP.map(([verb, rest]) => (
            <div key={verb} style={{ display: "flex", alignItems: "baseline", gap: 22 }}>
              <span
                style={{
                  fontFamily: MONO,
                  fontSize: 18,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: OVERLAY.accent,
                  width: 190,
                  flex: "0 0 190px",
                }}
              >
                {verb}
              </span>
              <span style={{ fontSize: 25, lineHeight: 1.3, color: OVERLAY.muted }}>{rest}</span>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: 46,
            fontFamily: MONO,
            fontSize: 16,
            color: OVERLAY.muted,
            display: "flex",
            gap: 12,
            alignItems: "center",
          }}
        >
          <span>The written manual</span>
          <span style={{ color: "rgba(200, 185, 223, 0.4)" }}>·</span>
          <span style={{ color: OVERLAY.accent }}>anvlkv.github.io/hey-listen/docs</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
