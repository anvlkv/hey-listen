/**
 * Geometry shared by the hero film and the manual video guide.
 *
 * Both compositions capture a burst as consecutive real states of one interaction and
 * retime it to a scene. The pointer the capture recorded is interpolated with the same
 * fractional frame the image crossfade uses, so the drawn cursor always sits on the
 * crosshair its frame produced.
 */

export type CursorPoint = {
  /** CSS px inside the captured viewport. */
  x: number;
  y: number;
  /** Normalized 0-1, origin top-left. */
  nx: number;
  ny: number;
};

type TimedFrame = { cursor?: CursorPoint };
type TimedShot = { seconds: number; frames: readonly TimedFrame[] };

/**
 * Fractional frame index of a burst at `seconds` into the shot. The last frame holds
 * for the rest of the scene.
 */
export const burstProgress = (shot: TimedShot, seconds: number): number => {
  const count = shot.frames.length;
  if (count <= 1) return 0;
  const t = Math.min(Math.max(seconds / shot.seconds, 0), 1);
  return t * (count - 1);
};

/** Cursor position in app px for a fractional frame of a burst. */
export const cursorPoint = (
  shot: TimedShot,
  progress: number,
  appWidth: number,
  appHeight: number,
): { x: number; y: number } | null => {
  const count = shot.frames.length;
  if (count === 0) return null;
  const clamped = Math.min(Math.max(progress, 0), count - 1);
  const index = Math.min(count - 1, Math.floor(clamped));
  const next = Math.min(count - 1, index + 1);
  const a = shot.frames[index].cursor;
  const b = shot.frames[next].cursor;
  if (!a && !b) return null;
  const from = a ?? b!;
  const to = b ?? a!;
  const blend = clamped - index;
  return {
    x: (from.nx + (to.nx - from.nx) * blend) * appWidth,
    y: (from.ny + (to.ny - from.ny) * blend) * appHeight,
  };
};
