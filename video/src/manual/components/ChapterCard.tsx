import type React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import type { GuideChapter } from "../manifest";
import { MONO, OVERLAY, SANS } from "../../hero/theme";

/**
 * The title card between chapters: the chapter number, its promise, and where it sits
 * in the guide. It reads like a chapter opener in the written manual.
 */
export const ChapterCard: React.FC<{
  chapter: GuideChapter;
  chapterIndex: number;
  chapterTotal: number;
  durationInFrames: number;
}> = ({ chapter, chapterIndex, chapterTotal, durationInFrames }) => {
  const frame = useCurrentFrame();

  // The cover is the video's first frame: it is fully lit from frame 0 (no fade from
  // black), and only fades out into the first step at the very end.
  const opacity = interpolate(
    frame,
    [durationInFrames - 10, durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const rise = interpolate(frame, [0, 14], [18, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const dots = Array.from({ length: chapterTotal }, (_, index) => index);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#0B0914",
        color: OVERLAY.ink,
        fontFamily: SANS,
        opacity,
      }}
    >
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(90% 80% at 22% 18%, rgba(192, 132, 252, 0.2) 0%, rgba(192, 132, 252, 0) 58%), radial-gradient(70% 60% at 90% 100%, rgba(96, 165, 250, 0.12) 0%, rgba(96, 165, 250, 0) 60%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 220,
          display: "flex",
          flexDirection: "column",
          gap: 28,
          translate: `0 ${rise}px`,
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
          <span>Hey Listen · video guide</span>
        </div>

        <div style={{ display: "flex", alignItems: "baseline", gap: 26 }}>
          <div
            style={{
              fontFamily: MONO,
              fontSize: 132,
              lineHeight: 1,
              color: "rgba(192, 132, 252, 0.34)",
              letterSpacing: "-0.04em",
            }}
          >
            {chapter.id}
          </div>
          <div
            style={{
              fontSize: 56,
              lineHeight: 1.05,
              fontWeight: 650,
              letterSpacing: "-0.02em",
              maxWidth: 980,
            }}
          >
            {chapter.title}
          </div>
        </div>

        <div
          style={{
            fontSize: 26,
            lineHeight: 1.45,
            color: OVERLAY.muted,
            maxWidth: 920,
          }}
        >
          {chapter.summary}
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
            width: 208,
            height: 208,
            borderRadius: 46,
            border: `1px solid ${OVERLAY.hair}`,
            boxShadow: `0 0 60px ${OVERLAY.accentSoft}, 0 18px 46px rgba(0, 0, 0, 0.45)`,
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
          gap: 18,
          fontFamily: MONO,
          fontSize: 15,
          color: OVERLAY.muted,
        }}
      >
        <span>
          Chapter {chapterIndex + 1} of {chapterTotal}
        </span>
        <div style={{ display: "flex", gap: 7 }}>
          {dots.map((index) => (
            <span
              key={index}
              style={{
                width: index === chapterIndex ? 26 : 10,
                height: 10,
                borderRadius: 6,
                backgroundColor:
                  index === chapterIndex
                    ? OVERLAY.accent
                    : "rgba(200, 185, 223, 0.28)",
              }}
            />
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
