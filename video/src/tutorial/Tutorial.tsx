import type React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { EmptyGuide } from "../manual/GuideScenes";
import { ChapterMusic } from "../manual/components/GuideAudio";
import { GuideStep } from "../manual/components/GuideStep";
import {
  buildTutorialScenes,
  manualChapterCount,
  tutorialChapterById,
  tutorialDurationInFrames,
  tutorialFlavour,
} from "./plan";
import { TutorialCard } from "./TutorialCard";
import { CloseCard } from "./CloseCard";

/**
 * One standalone tutorial film: a cover, one scene per captured step, a closing recap.
 *
 * `chapterId` picks which captured tutorial (`tutorial`, `tutorial-advanced`) the
 * composition plays; the steps are the manual guide's own `GuideStep` (caption bar,
 * shortcut chips, cursor, spotlight, timetable accents), so the films and the chapters
 * look and sound alike.
 */
export const Tutorial: React.FC<{ chapterId: string }> = (props) => {
  const chapter = tutorialChapterById(props.chapterId);
  if (!chapter) return <EmptyGuide />;

  const scenes = buildTutorialScenes(chapter);
  const totalFrames = tutorialDurationInFrames(chapter);
  const flavour = tutorialFlavour(chapter.id);

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0914" }}>
      <ChapterMusic chapter={chapter} totalFrames={totalFrames} />
      {scenes.map((scene) => {
        const key =
          scene.kind === "close"
            ? "close"
            : scene.kind === "chapter"
              ? "open"
              : `${scene.chapter.id}-${scene.shot.id}`;
        return (
          <Sequence
            key={key}
            name={key}
            from={scene.from}
            durationInFrames={scene.durationInFrames}
          >
            {scene.kind === "close" ? (
              <CloseCard
                durationInFrames={scene.durationInFrames}
                recap={flavour.recap}
              />
            ) : scene.kind === "chapter" ? (
              <TutorialCard
                chapter={chapter}
                chapterCount={manualChapterCount}
                durationInFrames={scene.durationInFrames}
                totalFrames={totalFrames}
                tagline={flavour.tagline}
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
};
