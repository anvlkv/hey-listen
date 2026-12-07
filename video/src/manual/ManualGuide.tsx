import type React from "react";
import { SCENES } from "./plan";
import { EmptyGuide, GuideScenes } from "./GuideScenes";

/**
 * The combined manual guide (M35.B): every captured chapter back to back.
 *
 * The deliverable is one video per chapter (`ManualChapter-<id>`); this composition is
 * the convenient full-length preview of the same scenes.
 */
export const ManualGuide: React.FC = () => {
  if (SCENES.length === 0) return <EmptyGuide />;
  return <GuideScenes scenes={SCENES} />;
};
