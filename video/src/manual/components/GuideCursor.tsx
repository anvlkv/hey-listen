import type React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { cursorPoint, type GuideShot } from "../manifest";
import { OVERLAY } from "../../hero/theme";

/**
 * The pointer the capture actually moved, drawn over the app.
 *
 * The guide uses a presentation ring rather than the hero's arrow: at a step's push-in
 * the ring stays legible on charts and toolbars, and it makes the hovered value (the
 * thing the caption is talking about) easy to find.
 */
export const GuideCursor: React.FC<{
  shot: GuideShot;
  progress: number;
  appHeight: number;
  /** The camera scale, so the ring keeps a constant size on screen. */
  scale: number;
}> = ({ shot, progress, appHeight, scale }) => {
  const frame = useCurrentFrame();
  const point = cursorPoint(shot, progress, appHeight);
  if (!point) return null;

  const pulse = interpolate(frame % 54, [0, 27, 54], [0.4, 0.85, 0.4]);
  const unit = 1 / Math.max(scale, 0.0001);
  const ring = 30 * unit;
  const dot = 8 * unit;

  return (
    <div style={{ position: "absolute", left: point.x, top: point.y }}>
      <div
        style={{
          position: "absolute",
          left: -ring / 2,
          top: -ring / 2,
          width: ring,
          height: ring,
          borderRadius: ring,
          border: `${2.5 * unit}px solid ${OVERLAY.ripple}`,
          boxShadow: `0 0 ${18 * unit}px ${OVERLAY.accentSoft}`,
          opacity: pulse,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: -dot / 2,
          top: -dot / 2,
          width: dot,
          height: dot,
          borderRadius: dot,
          backgroundColor: "#FFFFFF",
          boxShadow: `0 ${1 * unit}px ${4 * unit}px rgba(0, 0, 0, 0.6)`,
        }}
      />
    </div>
  );
};
