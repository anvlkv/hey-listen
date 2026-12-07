import type React from "react";
import { manifest } from "./manifest";
import { buildChapterScenes } from "./plan";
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
  const chapterIndex = manifest.chapters.findIndex(
    (chapter) => chapter.id === chapterId,
  );
  const chapter = manifest.chapters[chapterIndex];
  if (!chapter) return <EmptyGuide />;

  return (
    <>
      <ChapterMusic chapter={chapter} />
      <GuideScenes
        scenes={buildChapterScenes(
          chapter,
          chapterIndex,
          manifest.chapters.length,
        )}
      />
    </>
  );
};
