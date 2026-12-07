import type React from "react";
import { Audio, Sequence, staticFile } from "remotion";
import { chapterAudioSrc, type GuideChapter } from "../manifest";
import type { GuideStepEvent } from "../plan";

/** Level of the ambient bed: present, but well under the click/ding accents. */
const MUSIC_VOLUME = 0.32;
const CLICK_VOLUME = 0.5;
const DING_VOLUME = 0.62;

/**
 * The chapter's agent-composed ambient bed, looped for the whole video.
 *
 * The soundtrack is rendered from a fundsp synth graph (one graph per chapter) and staged
 * next to the shots; when the audio capture has not run, the film simply stays silent.
 */
export const ChapterMusic: React.FC<{ chapter: GuideChapter }> = ({ chapter }) => {
  const music = chapter.audio?.music;
  if (!music) return null;
  return (
    <Audio
      src={staticFile(chapterAudioSrc(chapter.id, music))}
      loop
      volume={MUSIC_VOLUME}
    />
  );
};

/**
 * The accents on one step: a click at every interaction, a ding at every success.
 *
 * Frames are step-local (the step is already inside its own `Sequence`), so each event is
 * placed with its own nested `Sequence` and mixed into the bed above.
 */
export const GuideStepAudio: React.FC<{
  chapter: GuideChapter;
  events: GuideStepEvent[];
}> = ({ chapter, events }) => {
  const { click, ding } = chapter.audio ?? {};
  if (!click && !ding) return null;
  return (
    <>
      {events.map((event) => {
        const file = event.kind === "success" ? ding : click;
        if (!file) return null;
        return (
          <Sequence
            key={`${event.kind}-${event.frame}-${event.label}`}
            from={event.frame}
            durationInFrames={90}
            layout="none"
          >
            <Audio
              src={staticFile(chapterAudioSrc(chapter.id, file))}
              volume={event.kind === "success" ? DING_VOLUME : CLICK_VOLUME}
            />
          </Sequence>
        );
      })}
    </>
  );
};
