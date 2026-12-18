import type React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import type { GuideChapter } from "../manual/manifest";
import { MONO, OVERLAY, SANS } from "../hero/theme";

/**
 * The tutorial's cover: lit from frame 0 (no fade from black), the app icon large in the
 * bottom-right corner, and the promise of the film in one line.
 */
export const TutorialCard: React.FC<{
  chapter: GuideChapter;
  chapterCount: number;
  durationInFrames: number;
  totalFrames: number;
  /** The cover's sub-line ("one complete pass", "one advanced case"). */
  tagline: string;
}> = ({ chapter, chapterCount, durationInFrames, totalFrames, tagline }) => {
  const frame = useCurrentFrame();

  // Only the outgoing edge fades, into the first step.
  const opacity = interpolate(frame, [durationInFrames - 12, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rise = interpolate(frame, [0, 16], [20, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const logo = interpolate(frame, [0, 22], [0.94, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const minutes = Math.max(1, Math.round(totalFrames / 30 / 60));

  return (
    <AbsoluteFill
      style={{ backgroundColor: "#0B0914", color: OVERLAY.ink, fontFamily: SANS, opacity }}
    >
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(90% 80% at 20% 16%, rgba(192, 132, 252, 0.22) 0%, rgba(192, 132, 252, 0) 58%), radial-gradient(70% 60% at 92% 100%, rgba(96, 165, 250, 0.14) 0%, rgba(96, 165, 250, 0) 60%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 170,
          display: "flex",
          flexDirection: "column",
          gap: 26,
          translate: `0 ${rise}px`,
          maxWidth: 1040,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontFamily: MONO,
            fontSize: 15,
            letterSpacing: "0.22em",
            color: OVERLAY.accent,
            textTransform: "uppercase",
          }}
        >
          <span>Hey Listen · video tutorial</span>
        </div>

        <div
          style={{
            fontSize: 66,
            lineHeight: 1.04,
            fontWeight: 680,
            letterSpacing: "-0.025em",
          }}
        >
          {chapter.title}
        </div>

        <div style={{ fontSize: 26, lineHeight: 1.45, color: OVERLAY.muted }}>
          {chapter.summary}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontFamily: MONO,
            fontSize: 16,
            letterSpacing: "0.08em",
            color: OVERLAY.accent,
            textTransform: "uppercase",
            paddingTop: 6,
          }}
        >
          <span>{minutes} minutes</span>
          <span style={{ color: "rgba(200, 185, 223, 0.4)" }}>·</span>
          <span>{tagline}</span>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          right: 84,
          bottom: 56,
          display: "flex",
          alignItems: "flex-end",
          gap: 20,
          transformOrigin: "100% 100%",
          scale: `${logo}`,
        }}
      >
        <div
          style={{
            textAlign: "right",
            fontFamily: MONO,
            fontSize: 15,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: OVERLAY.muted,
            paddingBottom: 10,
          }}
        >
          heylisten
        </div>
        <Img
          src={staticFile("manual/logo.png")}
          style={{
            width: 244,
            height: 244,
            borderRadius: 54,
            border: `1px solid ${OVERLAY.hair}`,
            boxShadow: `0 0 70px ${OVERLAY.accentSoft}, 0 18px 46px rgba(0, 0, 0, 0.45)`,
          }}
        />
      </div>

      <div
        style={{
          position: "absolute",
          left: 110,
          bottom: 96,
          display: "flex",
          alignItems: "center",
          gap: 12,
          fontFamily: MONO,
          fontSize: 15,
          color: OVERLAY.muted,
        }}
      >
        <span>Follows the {chapterCount}-chapter written manual</span>
        <span style={{ color: "rgba(200, 185, 223, 0.4)" }}>·</span>
        <span>anvlkv.github.io/hey-listen</span>
      </div>
    </AbsoluteFill>
  );
};
