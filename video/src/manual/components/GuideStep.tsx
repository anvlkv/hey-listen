import type React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import {
  APP_W,
  FILM_H,
  FILM_W,
  burstProgress,
  shotHeight,
  type GuideChapter,
  type GuideShot,
} from "../manifest";
import type { GuideStepEvent } from "../plan";
import { GuideCursor } from "./GuideCursor";
import { GuideHighlight } from "./GuideHighlight";
import { GuideStepAudio } from "./GuideAudio";
import { ShotFrame } from "./ShotFrame";
import { MacWindow } from "./MacWindow";
import { MENU_BAR_H, MacMenuBar } from "./MacMenuBar";
import {
  CAPTION_BAR,
  GuideCaptionBar,
  GuideTopBar,
  TOP_BAR,
} from "./GuideBars";

const CONTENT_H = FILM_H - TOP_BAR - CAPTION_BAR;
const FIT_MARGIN = 120;

/** A gentle settle at the head of every step so consecutive framings never snap. */
const SETTLE_FRAMES = 22;

/**
 * One captured step, framed by its `focus` rect.
 *
 * The app surface is drawn at `APP_W x shot.appHeight` inside a camera that centres the
 * focus rect and scales it up enough to read. The camera **settles** from a slightly wider
 * framing rather than snapping, drifts slowly for the whole step, and the focus rect gets
 * a spotlight (dimmed surroundings + a glowing outline). Interaction frames logged by the
 * capture drive a click ripple and an audible tick.
 */
export const GuideStep: React.FC<{
  chapter: GuideChapter;
  shot: GuideShot;
  stepIndex: number;
  stepTotal: number;
  durationInFrames: number;
  events: GuideStepEvent[];
}> = ({
  chapter,
  shot,
  stepIndex,
  stepTotal,
  durationInFrames,
  events,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // A shot may come from another window (the shortcuts dialog), so its aspect is its own.
  const appH = shotHeight(shot);
  // A synthesized menu bar sits above the app (a webview capture cannot contain it).
  const menuH = shot.menu ? MENU_BAR_H : 0;
  const contentTop = TOP_BAR + menuH;
  const contentH = CONTENT_H - menuH;

  const rect = shot.focus ? shot.frames[0]?.rects[shot.focus] : undefined;
  const box = rect
    ? {
        x: rect.x * APP_W,
        y: rect.y * appH,
        width: rect.width * APP_W,
        height: rect.height * appH,
      }
    : null;
  // A full-width band (toolbar, Timeline) or the whole app is not a subject to spot; the
  // whole window already reads. Narrow/compact regions get the spotlight.
  const spot = box && box.width < APP_W * 0.9 ? box : null;

  const wholeScale = Math.min(
    (FILM_W - FIT_MARGIN) / APP_W,
    (contentH - 24) / appH,
  );
  const focusScale = box
    ? Math.min(
        (FILM_W - FIT_MARGIN) / (box.width + 56),
        (contentH - 36) / (box.height + 56),
      )
    : wholeScale;
  const baseScale = Math.min(2.4, Math.max(wholeScale, focusScale));

  // Settle in from a slightly wider framing, then drift outward very slowly.
  const settleFloor = Math.max(0.94, wholeScale / baseScale);
  const settle =
    frame < SETTLE_FRAMES
      ? interpolate(frame, [0, SETTLE_FRAMES], [settleFloor, 1], {
          easing: Easing.out(Easing.cubic),
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;
  const drift = interpolate(frame, [0, durationInFrames], [1, 1.025], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scale = baseScale * settle * drift;

  const centreX = box ? box.x + box.width / 2 : APP_W / 2;
  const centreY = box ? box.y + box.height / 2 : appH / 2;
  const wantX = FILM_W / 2 - centreX * scale;
  const wantY = contentH / 2 - centreY * scale;
  // Keep the captured surface covering the content area: a focus on a region near an
  // edge would otherwise reveal the backdrop on the opposite side.
  const scaledW = APP_W * scale;
  const scaledH = appH * scale;
  const cameraX =
    scaledW <= FILM_W
      ? (FILM_W - scaledW) / 2
      : Math.min(0, Math.max(FILM_W - scaledW, wantX));
  const cameraY =
    scaledH <= contentH
      ? (contentH - scaledH) / 2
      : Math.min(0, Math.max(contentH - scaledH, wantY));

  // Matches the scene overlap so the outgoing and incoming steps cross-dissolve.
  const fade = Math.min(12, Math.max(7, Math.round(durationInFrames * 0.12)));
  const opacity = interpolate(
    frame,
    [0, fade, durationInFrames - fade, durationInFrames],
    [0, 1, 1, 0],
    {
      easing: Easing.inOut(Easing.quad),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  const progress = burstProgress(shot, frame / fps);
  const hasCursor = shot.frames.some((item) => item.cursor);
  // The subject rectangle after the camera transform, for the screen-space spotlight.
  const screenBox = spot
    ? {
        x: cameraX + spot.x * scale,
        y: cameraY + spot.y * scale,
        width: spot.width * scale,
        height: spot.height * scale,
      }
    : null;
  const interactions = events
    .filter((event) => event.kind === "interaction")
    .map((event) => event.frame);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity,
        backgroundColor: "#0B0914",
      }}
    >
      <GuideStepAudio chapter={chapter} events={events} />

      {shot.chrome === "mac" ? (
        <MacWindow chapterId={chapter.id} shot={shot} progress={progress} />
      ) : (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: contentTop,
            width: FILM_W,
            height: contentH,
            overflow: "hidden",
            backgroundColor: shot.theme === "light" ? "#FFFFFF" : "#12081F",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: APP_W,
              height: appH,
              transformOrigin: "0 0",
              transform: `translate(${cameraX}px, ${cameraY}px) scale(${scale})`,
            }}
          >
            <ShotFrame
              chapterId={chapter.id}
              shot={shot}
              progress={progress}
              appHeight={appH}
            />
            {hasCursor ? (
              <GuideCursor
                shot={shot}
                progress={progress}
                appHeight={appH}
                scale={scale}
                clicks={interactions}
              />
            ) : null}
          </div>
          {screenBox ? (
            <GuideHighlight
              box={screenBox}
              contentWidth={FILM_W}
              contentHeight={contentH}
              frame={frame}
              durationInFrames={durationInFrames}
            />
          ) : null}
        </div>
      )}

      {shot.menu ? <MacMenuBar menu={shot.menu} /> : null}

      <GuideTopBar
        chapter={chapter}
        stepIndex={stepIndex}
        stepTotal={stepTotal}
      />
      <GuideCaptionBar chapter={chapter} shot={shot} />
    </div>
  );
};
