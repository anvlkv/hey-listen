import type React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import type { GuideScene } from "./plan";
import { ChapterCard } from "./components/ChapterCard";
import { GuideStep } from "./components/GuideStep";
import { MONO, OVERLAY, SANS } from "../hero/theme";

/** The shared scene list: one composition per chapter, or the combined preview. */
export const GuideScenes: React.FC<{ scenes: GuideScene[] }> = ({ scenes }) => (
  <AbsoluteFill style={{ backgroundColor: "#0B0914" }}>
    {scenes.map((scene) => {
      const key =
        scene.kind === "chapter"
          ? `chapter-${scene.chapter.id}`
          : `${scene.chapter.id}-${scene.shot.id}`;
      return (
        <Sequence
          key={key}
          name={key}
          from={scene.from}
          durationInFrames={scene.durationInFrames}
        >
          {scene.kind === "chapter" ? (
            <ChapterCard
              chapter={scene.chapter}
              chapterIndex={scene.chapterIndex}
              chapterTotal={scene.chapterTotal}
              durationInFrames={scene.durationInFrames}
            />
          ) : (
            <GuideStep
              chapter={scene.chapter}
              shot={scene.shot}
              stepIndex={scene.stepIndex}
              stepTotal={scene.stepTotal}
              durationInFrames={scene.durationInFrames}
              events={scene.events}
            />
          )}
        </Sequence>
      );
    })}
  </AbsoluteFill>
);

/** Shown when no chapter has been captured yet. */
export const EmptyGuide: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: "#0B0914",
      color: OVERLAY.ink,
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "column",
      gap: 20,
      fontFamily: SANS,
    }}
  >
    <div
      style={{
        fontFamily: MONO,
        fontSize: 16,
        letterSpacing: "0.22em",
        textTransform: "uppercase",
        color: OVERLAY.accent,
      }}
    >
      Hey Listen · video guide
    </div>
    <div style={{ fontSize: 40, fontWeight: 650 }}>
      No chapters captured yet.
    </div>
    <div style={{ fontFamily: MONO, fontSize: 18, color: OVERLAY.muted }}>
      npm run capture:manual-video
    </div>
    <div style={{ fontFamily: MONO, fontSize: 18, color: OVERLAY.muted }}>
      npm run merge:manual
    </div>
  </AbsoluteFill>
);
