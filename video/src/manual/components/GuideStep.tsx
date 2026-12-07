import type React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import {
  APP_W,
  FILM_H,
  FILM_W,
  burstProgress,
  shotHeight,
  type GuideChapter,
  type GuideShot,
} from "../manifest";
import { GuideCursor } from "./GuideCursor";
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

/**
 * One captured step, framed by its `focus` rect.
 *
 * The app surface is drawn at `APP_W x shot.appHeight` inside a camera that centres the
 * focus rect in the content area and scales it up enough to read. A step with no focus
 * shows the whole window, with a slow 2 % drift so the frame does not feel frozen.
 */
export const GuideStep: React.FC<{
  chapter: GuideChapter;
  shot: GuideShot;
  stepIndex: number;
  stepTotal: number;
  durationInFrames: number;
}> = ({ chapter, shot, stepIndex, stepTotal, durationInFrames }) => {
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
  const drift = box
    ? 1
    : interpolate(frame, [0, durationInFrames], [1, 1.02], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
  const scale = baseScale * drift;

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

  const opacity = interpolate(
    frame,
    [0, 7, durationInFrames - 7, durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const progress = burstProgress(shot, frame / fps);
  const hasCursor = shot.frames.some((item) => item.cursor);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity,
        backgroundColor: "#0B0914",
      }}
    >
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
              />
            ) : null}
          </div>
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
