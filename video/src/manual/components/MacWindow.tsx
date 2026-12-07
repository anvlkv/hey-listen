import type React from "react";
import { AbsoluteFill } from "remotion";
import { APP_W, FILM_H, FILM_W, shotHeight, type GuideShot } from "../manifest";
import { OVERLAY, SANS } from "../../hero/theme";
import { CAPTION_BAR, TOP_BAR } from "./GuideBars";
import { ShotFrame } from "./ShotFrame";

const CONTENT_H = FILM_H - TOP_BAR - CAPTION_BAR;
const TITLE_H = 36;

/**
 * A captured window (the shortcuts dialog, the log, a second project) presented as a
 * **macOS window** instead of a bare screenshot.
 *
 * The capture never contains OS chrome or a second window; the film supplies the title
 * bar, traffic lights and desktop backdrop, so a dialog reads as a real window floating
 * over the desktop.
 */
export const MacWindow: React.FC<{
  chapterId: string;
  shot: GuideShot;
  progress: number;
}> = ({ chapterId, shot, progress }) => {
  const aspect = shot.viewport.width / shot.viewport.height;
  const maxImageH = CONTENT_H - 120 - TITLE_H;
  const imageW = Math.min(FILM_W - 160, maxImageH * aspect);
  const imageH = imageW / aspect;
  const windowH = imageH + TITLE_H;
  const left = (FILM_W - imageW) / 2;
  const top = (CONTENT_H - windowH) / 2;
  const appH = shotHeight(shot);
  const title = shot.chromeTitle ?? shot.id;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: TOP_BAR,
        width: FILM_W,
        height: CONTENT_H,
        overflow: "hidden",
        background:
          "radial-gradient(80% 70% at 50% 18%, #2a2038 0%, #17101f 55%, #0b0812 100%)",
      }}
    >
      <AbsoluteFill
        style={{
          background:
            "repeating-linear-gradient(135deg, rgba(255,255,255,0.018) 0 2px, transparent 2px 8px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left,
          top,
          width: imageW,
          height: windowH,
          borderRadius: 12,
          overflow: "hidden",
          border: `1px solid ${OVERLAY.hair}`,
          boxShadow:
            "0 30px 80px rgba(0, 0, 0, 0.55), 0 2px 0 rgba(255,255,255,0.04) inset",
          backgroundColor: "#1b1426",
        }}
      >
        <div
          style={{
            position: "relative",
            height: TITLE_H,
            display: "flex",
            alignItems: "center",
            padding: "0 14px",
            background: "linear-gradient(#2a2233, #221a2c)",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            fontFamily: SANS,
          }}
        >
          <div style={{ display: "flex", gap: 8 }}>
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: 12,
                backgroundColor: "#ff5f57",
              }}
            />
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: 12,
                backgroundColor: "#febc2e",
              }}
            />
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: 12,
                backgroundColor: "#28c840",
              }}
            />
          </div>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              textAlign: "center",
              fontSize: 14,
              letterSpacing: "0.01em",
              color: OVERLAY.muted,
              pointerEvents: "none",
            }}
          >
            {title}
          </div>
        </div>
        <div
          style={{
            position: "relative",
            width: imageW,
            height: imageH,
            overflow: "hidden",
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
              transform: `scale(${imageW / APP_W})`,
            }}
          >
            <ShotFrame
              chapterId={chapterId}
              shot={shot}
              progress={progress}
              appHeight={appH}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
