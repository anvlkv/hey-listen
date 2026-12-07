import type React from "react";
import { Img, staticFile } from "remotion";
import { APP_W, shotSrc, type GuideShot } from "../manifest";

/** One still, or a burst crossfading adjacent captured frames. */
export const ShotFrame: React.FC<{
  chapterId: string;
  shot: GuideShot;
  progress: number;
  appHeight: number;
}> = ({ chapterId, shot, progress, appHeight }) => {
  const frames = shot.frames;
  if (frames.length === 0) {
    return (
      <div
        style={{
          width: APP_W,
          height: appHeight,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#C8B9DF",
          fontFamily: "ui-monospace, monospace",
          fontSize: 22,
        }}
      >
        “{shot.id}” has no captured frames — re-run `npm run
        capture:manual-video`
      </div>
    );
  }

  const index = Math.min(frames.length - 1, Math.floor(progress));
  const next = Math.min(frames.length - 1, index + 1);
  const blend = progress - index;
  const style = {
    position: "absolute" as const,
    left: 0,
    top: 0,
    width: APP_W,
    height: appHeight,
  };

  return (
    <>
      <Img
        src={staticFile(shotSrc(chapterId, frames[index].image))}
        style={style}
      />
      {next !== index && blend > 0.002 ? (
        <Img
          src={staticFile(shotSrc(chapterId, frames[next].image))}
          style={{ ...style, opacity: blend }}
        />
      ) : null}
    </>
  );
};
