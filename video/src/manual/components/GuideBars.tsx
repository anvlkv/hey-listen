import type React from "react";
import type { GuideChapter, GuideShot } from "../manifest";
import { MONO, OVERLAY, SANS } from "../../hero/theme";

export const TOP_BAR = 54;
export const CAPTION_BAR = 108;

/** The strip above the app: which chapter, and how far through its steps we are. */
export const GuideTopBar: React.FC<{
  chapter: GuideChapter;
  stepIndex: number;
  stepTotal: number;
}> = ({ chapter, stepIndex, stepTotal }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      height: TOP_BAR,
      display: "flex",
      alignItems: "center",
      gap: 14,
      padding: "0 42px",
      backgroundColor: "rgba(10, 8, 18, 0.94)",
      borderBottom: `1px solid ${OVERLAY.hair}`,
      color: OVERLAY.ink,
      fontFamily: SANS,
    }}
  >
    <span
      style={{
        width: 8,
        height: 8,
        borderRadius: 8,
        backgroundColor: OVERLAY.accent,
        boxShadow: `0 0 12px ${OVERLAY.accentSoft}`,
      }}
    />
    <span style={{ fontFamily: MONO, fontSize: 15, color: OVERLAY.accent }}>
      {chapter.id}
    </span>
    <span style={{ fontSize: 19, fontWeight: 600, letterSpacing: "-0.005em" }}>
      {chapter.title}
    </span>
    <span style={{ flex: 1 }} />
    <span style={{ fontFamily: MONO, fontSize: 14, color: OVERLAY.muted }}>
      Step {stepIndex + 1} of {stepTotal}
    </span>
    <div
      style={{
        position: "absolute",
        left: 0,
        bottom: -1,
        height: 2,
        width: `${((stepIndex + 1) / stepTotal) * 100}%`,
        backgroundColor: OVERLAY.accent,
      }}
    />
  </div>
);

/** The caption band under the app: the explanation, and any chords the step uses. */
export const GuideCaptionBar: React.FC<{
  chapter: GuideChapter;
  shot: GuideShot;
}> = ({ chapter, shot }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: CAPTION_BAR,
      display: "flex",
      alignItems: "center",
      gap: 26,
      padding: "0 42px",
      backgroundColor: "rgba(10, 8, 18, 0.96)",
      borderTop: `1px solid ${OVERLAY.hair}`,
      color: OVERLAY.ink,
      fontFamily: SANS,
    }}
  >
    <div
      style={{
        fontFamily: MONO,
        fontSize: 15,
        color: OVERLAY.accent,
        border: `1px solid ${OVERLAY.hair}`,
        borderRadius: 7,
        padding: "5px 9px",
        letterSpacing: "0.02em",
      }}
    >
      {chapter.id}
    </div>
    <div
      style={{
        flex: 1,
        fontSize: 25,
        lineHeight: 1.35,
        letterSpacing: "-0.005em",
      }}
    >
      {shot.caption}
    </div>
    {shot.shortcut && shot.shortcut.length > 0 ? (
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "flex-end",
          gap: 7,
          maxWidth: 430,
        }}
      >
        {shot.shortcut.map((chord) => (
          <div
            key={chord}
            style={{
              fontFamily: MONO,
              fontSize: 14.5,
              color: OVERLAY.ink,
              backgroundColor: OVERLAY.panel,
              border: `1px solid ${OVERLAY.hair}`,
              borderRadius: 7,
              padding: "6px 10px",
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
