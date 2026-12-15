import type React from "react";
import { buildChapterScenes, CHAPTERS } from "./plan";
import { EmptyGuide, GuideScenes } from "./GuideScenes";
import { ChapterMusic } from "./components/GuideAudio";

/**
 * One chapter of the manual as its own video.
 *
 * The composition id is `ManualChapter-<id>` (added in `Root.tsx` for every captured
 * chapter); `render-manual.mjs` renders each one to `manual-<id>.mp4`.
 */
export const ManualChapter: React.FC<{ chapterId: string }> = ({
  chapterId,
}) => {
  const chapterIndex = CHAPTERS.findIndex((chapter) => chapter.id === chapterId);
  const chapter = CHAPTERS[chapterIndex];
  if (!chapter) return <EmptyGuide />;

  return (
    <>
      <ChapterMusic chapter={chapter} />
      <GuideScenes
        scenes={buildChapterScenes(chapter, chapterIndex, CHAPTERS.length)}
      />
    </>
  );
};
