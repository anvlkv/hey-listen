import { Composition } from "remotion";
import { HeroFilm } from "./HeroFilm";
import { ManualGuide } from "./manual/ManualGuide";
import { ManualChapter } from "./manual/ManualChapter";
import {
  CHAPTERS,
  chapterDurationInFrames,
  GUIDE_DURATION_IN_FRAMES,
} from "./manual/plan";
import { Tutorial } from "./tutorial/Tutorial";
import {
  TUTORIALS,
  tutorialCompositionId,
  tutorialDurationInFrames,
} from "./tutorial/plan";
import { LOOP_DURATION_SECONDS } from "./hero/manifest";

const FPS = 30;

// Each <Composition> is an entry in the sidebar.

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="HeroFilm"
        component={HeroFilm}
        durationInFrames={Math.round(LOOP_DURATION_SECONDS * FPS)}
        fps={FPS}
        width={1600}
        height={900}
      />
      <Composition
        id="ManualGuide"
        component={ManualGuide}
        durationInFrames={GUIDE_DURATION_IN_FRAMES}
        fps={FPS}
        width={1600}
        height={900}
      />
      {CHAPTERS.map((chapter) => (
        <Composition
          key={chapter.id}
          id={`ManualChapter-${chapter.id}`}
          component={ManualChapter}
          defaultProps={{ chapterId: chapter.id }}
          durationInFrames={chapterDurationInFrames(chapter)}
          fps={FPS}
          width={1600}
          height={900}
        />
      ))}
      {TUTORIALS.map((chapter) => (
        <Composition
          key={chapter.id}
          id={tutorialCompositionId(chapter.id)}
          component={Tutorial}
          defaultProps={{ chapterId: chapter.id }}
          durationInFrames={tutorialDurationInFrames(chapter)}
          fps={FPS}
          width={1600}
          height={900}
        />
      ))}
    </>
  );
};
