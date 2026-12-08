import type React from "react";
import {interpolate, useCurrentFrame} from "remotion";
import type {SceneSpec} from "../plan";
import {MONO, OVERLAY, SANS} from "../theme";

/**
 * The film's lower third: the landing section, one explanatory line, and the chords that
 * belong to the beat.
 *
 * It sits above the agent log and inside the landing's safe area (y 12–88 %). The caption
 * fades in after the cut and away before the next, so it never fights the cross-dissolve;
 * a success beat brightens the kicker dot for a moment, the visual counterpart of a ding.
 */
export const Caption: React.FC<{
  spec: SceneSpec;
  durationInFrames: number;
  success: boolean;
}> = ({spec, durationInFrames, success}) => {
  const frame = useCurrentFrame();
  if (!spec.caption) return null;

  // The caption is short by design, so it should sit on screen, not flash past: it is
  // fully lit from frame 14 and holds until the last few frames of the scene.
  const opacity = Math.min(
    interpolate(frame, [4, 14], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
    interpolate(frame, [durationInFrames - 12, durationInFrames - 3], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );
  if (opacity <= 0.001) return null;

  const rise = interpolate(frame, [4, 16], [8, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const glow = success ? 1 : 0.55;

  return (
    <div
      style={{
        position: "absolute",
        left: 46,
        right: 46,
        bottom: 172,
        display: "flex",
        alignItems: "flex-end",
        gap: 22,
        opacity,
        translate: `0 ${rise}px`,
        fontFamily: SANS,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 9,
          maxWidth: 1010,
          padding: "13px 20px 14px 17px",
          borderRadius: 14,
          backgroundColor: "rgba(10, 8, 18, 0.8)",
          border: `1px solid ${OVERLAY.hair}`,
          boxShadow: "0 18px 44px rgba(0, 0, 0, 0.42)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontFamily: MONO,
            fontSize: 12.5,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            color: OVERLAY.accent,
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: 7,
              backgroundColor: OVERLAY.accent,
              opacity: glow,
              boxShadow: `0 0 12px ${OVERLAY.accentSoft}`,
            }}
          />
          {spec.kicker}
        </div>
        <div
          style={{
            paddingLeft: 15,
            borderLeft: `2px solid rgba(192, 132, 252, 0.5)`,
            fontSize: 21,
            lineHeight: 1.35,
            letterSpacing: "-0.004em",
            color: OVERLAY.ink,
          }}
        >
          {spec.caption}
        </div>
      </div>

      <span style={{flex: 1}} />

      {spec.shortcuts && spec.shortcuts.length > 0 ? (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "flex-end",
            gap: 7,
            maxWidth: 360,
          }}
        >
          {spec.shortcuts.map((chord) => (
            <div
              key={chord}
              style={{
                fontFamily: MONO,
                fontSize: 14,
                color: OVERLAY.ink,
                backgroundColor: OVERLAY.panel,
                border: `1px solid ${OVERLAY.hair}`,
                borderRadius: 7,
                padding: "5px 9px",
                whiteSpace: "nowrap",
              }}
            >
              {chord}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
};
