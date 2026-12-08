import type React from "react";
import { Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { chapterAudioSrc, FPS, type GuideChapter } from "../manifest";
import { chapterDurationInFrames, type GuideStepEvent } from "../plan";

/** Level of the ambient bed: present, but well under the click/ding accents. */
const MUSIC_VOLUME = 0.28;
const CLICK_VOLUME = 0.5;
const DING_VOLUME = 0.62;

/** Seconds the bed takes to fade to silence at the very end of the chapter. */
const MUSIC_FADE_SECONDS = 2.4;

/**
 * The chapter's agent-composed ambient bed, looped for the whole video and faded out as
 * the film ends.
 *
 * The soundtrack is rendered from a fundsp synth graph (one graph per film) and staged
 * next to the shots; when the audio capture has not run, the film simply stays silent.
 * The composition frame is film-local, which is exactly the bed's timeline here.
 */
export const ChapterMusic: React.FC<{ chapter: GuideChapter }> = ({ chapter }) => {
  const frame = useCurrentFrame();
  const music = chapter.audio?.music;
  if (!music) return null;

  // A cosine fade over the closing seconds, so the bed never stops on a hard cut. The
  // composition frame is chapter-local, which is exactly the bed's timeline here.
  const total = chapterDurationInFrames(chapter);
  const fadeFrames = Math.min(Math.round(MUSIC_FADE_SECONDS * FPS), Math.floor(total * 0.3));
  const fadeStart = total - fadeFrames;
  const level =
    frame < fadeStart || fadeFrames <= 0
      ? MUSIC_VOLUME
      : MUSIC_VOLUME * 0.5 * (1 + Math.cos((Math.PI * (frame - fadeStart)) / fadeFrames));

  return (
    <Audio
      src={staticFile(chapterAudioSrc(chapter.id, music))}
      loop
      volume={level}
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
