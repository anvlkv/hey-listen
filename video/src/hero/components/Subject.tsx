import type React from "react";
import {interpolate} from "remotion";
import {APP_H, APP_W, type Rect, toApp} from "../manifest";

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

/**
 * The spotlight on the region a beat is naming.
 *
 * It lives inside the camera, in app space, so it travels with the push-in. The
 * surroundings dim with four solid rectangles (a `box-shadow` this large is clipped by
 * the transformed, overflow-hidden camera), and a pulsing outline marks the subject —
 * the caption's noun is findable at a glance even when the push-in alone is ambiguous.
 *
 * Thickness is divided by the camera scale so the outline stays a constant width on
 * screen however far the lens has moved in.
 */
export const Subject: React.FC<{
  rect: Rect;
  scale: number;
  frame: number;
  durationInFrames: number;
}> = ({rect, scale, frame, durationInFrames}) => {
  // A full-width band or the whole app is not a subject to spot; the window already reads.
  if (rect.width > 0.92 || rect.height > 0.92) return null;

  const appear = interpolate(frame, [7, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const leave = interpolate(
    frame,
    [durationInFrames - 18, durationInFrames - 6],
    [1, 0],
    {extrapolateLeft: "clamp", extrapolateRight: "clamp"},
  );
  const opacity = Math.min(appear, leave);
  if (opacity <= 0.001) return null;

  const box = toApp(rect);
  const unit = 1 / Math.max(scale, 0.0001);
  const pad = 10 * unit;
  const x = clamp(box.x - pad, 0, APP_W);
  const y = clamp(box.y - pad, 0, APP_H);
  const right = clamp(box.x + box.width + pad, 0, APP_W);
  const bottom = clamp(box.y + box.height + pad, 0, APP_H);
  const dim = `rgba(6, 3, 12, ${0.5 * opacity})`;
  const pulse = 0.82 + 0.18 * Math.sin((frame / 54) * Math.PI * 2);

  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: APP_W,
          height: y,
          backgroundColor: dim,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: bottom,
          width: APP_W,
          height: APP_H - bottom,
          backgroundColor: dim,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: y,
          width: x,
          height: bottom - y,
          backgroundColor: dim,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: right,
          top: y,
          width: APP_W - right,
          height: bottom - y,
          backgroundColor: dim,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: x,
          top: y,
          width: right - x,
          height: bottom - y,
          borderRadius: 13 * unit,
          border: `${2 * unit}px solid rgba(216, 180, 254, ${0.92 * opacity})`,
          boxShadow: `0 0 ${24 * unit}px ${5 * unit}px rgba(192, 132, 252, ${
            0.42 * opacity * pulse
          })`,
          pointerEvents: "none",
        }}
      />
    </>
  );
};

