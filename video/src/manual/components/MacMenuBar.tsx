import type React from "react";
import { FILM_W, type GuideMenu } from "../manifest";
import { MONO, OVERLAY, SANS } from "../../hero/theme";
import { TOP_BAR } from "./GuideBars";

export const MENU_BAR_H = 30;
const MENUS = ["File", "Edit", "View", "Window", "Help"];

/**
 * The macOS system menu the step is about.
 *
 * A screen capture of the app's webview cannot contain the native menu bar, so the film
 * draws one: the bar, the open dropdown and the highlighted item. The captured app stays
 * the real app underneath.
 */
export const MacMenuBar: React.FC<{ menu: GuideMenu }> = ({ menu }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: TOP_BAR,
      width: FILM_W,
      height: MENU_BAR_H,
      display: "flex",
      alignItems: "center",
      gap: 4,
      padding: "0 14px",
      backgroundColor: "rgba(18, 13, 26, 0.95)",
      borderBottom: `1px solid ${OVERLAY.hair}`,
      fontFamily: SANS,
      color: OVERLAY.ink,
      zIndex: 20,
    }}
  >
    <AppleMark />
    <span style={{ fontSize: 13.5, fontWeight: 700, padding: "0 8px" }}>
      Hey Listen
    </span>
    {MENUS.map((name) => {
      const active = name === menu.menu;
      return (
        <span key={name} style={{ position: "relative" }}>
          <span
            style={{
              display: "inline-block",
              fontSize: 13.5,
              padding: "4px 8px",
              borderRadius: 5,
              backgroundColor: active
                ? "rgba(192, 132, 252, 0.28)"
                : "transparent",
              color: active ? OVERLAY.ink : "rgba(246, 241, 255, 0.88)",
            }}
          >
            {name}
          </span>
          {active ? (
            <div
              style={{
                position: "absolute",
                left: 0,
                top: MENU_BAR_H - 2,
                width: 286,
                padding: 6,
                borderRadius: 9,
                backgroundColor: "rgba(32, 25, 43, 0.98)",
                border: `1px solid ${OVERLAY.hair}`,
                boxShadow: "0 24px 60px rgba(0, 0, 0, 0.55)",
                backdropFilter: "blur(14px)",
              }}
            >
              {menu.items.map((item) => {
                const selected = item === menu.selected;
                return (
                  <div
                    key={item}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      height: 31,
                      padding: "0 10px",
                      borderRadius: 6,
                      fontSize: 14,
                      backgroundColor: selected
                        ? OVERLAY.accent
                        : "transparent",
                      color: selected ? "#160A24" : OVERLAY.ink,
                      fontWeight: selected ? 600 : 400,
                    }}
                  >
                    {item}
                  </div>
                );
              })}
            </div>
          ) : null}
        </span>
      );
    })}
    <span style={{ flex: 1 }} />
    <span style={{ fontFamily: MONO, fontSize: 12, color: OVERLAY.muted }}>
      Tue 9:41
    </span>
  </div>
);

/** A small apple silhouette, so the bar reads as macOS at a glance. */
const AppleMark: React.FC = () => (
  <svg viewBox="0 0 20 22" width={15} height={17} style={{ marginRight: 2 }}>
    <path
      d="M10.2 5.1c-2 0-3.1-1-5-1C2.7 4.1.4 6.9.4 11c0 5.1 3.1 9.3 5.2 9.3 1.1 0 2.1-.8 3.2-.8s2 .8 3.2.8c2.2 0 4.4-3.2 4.4-7.1 0-3.2-1.3-5.4-3.2-6.3-.1 0-1.2-.5-2-1.8z"
      fill="#F6F1FF"
    />
    <path
      d="M11.6 3.1C11.6 1.5 12.7 0 14.8 0c0 1.9-1.5 3.2-3.2 3.1z"
      fill="#F6F1FF"
    />
  </svg>
);
