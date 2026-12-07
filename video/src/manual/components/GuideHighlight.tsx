import type React from "react";
import { interpolate } from "remotion";

/** The subject's rectangle in **screen** px, already through the camera transform. */
type Box = { x: number; y: number; width: number; height: number };

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

/**
 * The spotlight over the region a step is talking about.
 *
 * It lives in the **content area's** coordinate space (not inside the scaled app layer)
 * and dims the surroundings with four solid rectangles rather than a huge `box-shadow`,
 * which Skia clips inside an overflow-hidden, transformed subtree. The outline pulses, so
 * the caption's noun is findable at a glance where the push-in alone is ambiguous.
 */
export const GuideHighlight: React.FC<{
  box: Box;
  contentWidth: number;
  contentHeight: number;
  frame: number;
  durationInFrames: number;
}> = ({ box, contentWidth, contentHeight, frame, durationInFrames }) => {
  const appear = interpolate(frame, [7, 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const leave = interpolate(
    frame,
    [durationInFrames - 20, durationInFrames - 7],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const opacity = Math.min(appear, leave);
  if (opacity <= 0.001) return null;

  const pulse = 0.82 + 0.18 * Math.sin((frame / 54) * Math.PI * 2);
  const pad = 9;
  const x = clamp(box.x - pad, 0, contentWidth);
  const y = clamp(box.y - pad, 0, contentHeight);
  const right = clamp(box.x + box.width + pad, 0, contentWidth);
  const bottom = clamp(box.y + box.height + pad, 0, contentHeight);
  const dim = `rgba(6, 3, 12, ${0.6 * opacity})`;

  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: contentWidth,
          height: y,
          backgroundColor: dim,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: bottom,
          width: contentWidth,
          height: contentHeight - bottom,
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
          width: contentWidth - right,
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
          borderRadius: 13,
          border: `2px solid rgba(216, 180, 254, ${0.92 * opacity})`,
          boxShadow: `0 0 24px 5px rgba(192, 132, 252, ${0.42 * opacity * pulse})`,
          pointerEvents: "none",
        }}
      />
    </>
  );
};
