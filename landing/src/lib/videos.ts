/**
 * The manual's films, keyed by chapter number (`001-shell` → `001`).
 *
 * Every film is rendered from the `video/` Remotion project (`npm run render:manual`) —
 * see `video/README.md`. The docs content layer keeps the number at the head of every
 * chapter id, so `DocsLayout` needs no per-page data.
 */
export interface ChapterFilm {
  /** The number in `vimeo.com/<id>`. */
  vimeoId: string;
  /** The rendered runtime in seconds, printed beside the player. */
  seconds: number;
}

/**
 * The standalone tutorial: one longer film, not a chapter.
 *
 * It is named here once — the chapter map points at it, and the manual's index page
 * embeds it directly.
 */
export const tutorialFilm: ChapterFilm = {
  vimeoId: "1253615922",
  seconds: 240,
};

export const chapterFilms: Readonly<Record<string, ChapterFilm>> = {
  "001": { vimeoId: "1253473060", seconds: 60 },
  "002": { vimeoId: "1253473058", seconds: 40 },
  "003": { vimeoId: "1253473059", seconds: 39 },
  "004": { vimeoId: "1253473056", seconds: 41 },
  "005": { vimeoId: "1253473192", seconds: 40 },
  "006": { vimeoId: "1253473316", seconds: 32 },
  "007": { vimeoId: "1253473497", seconds: 45 },
  "008": { vimeoId: "1253473574", seconds: 25 },
  "009": { vimeoId: "1253473745", seconds: 32 },
  "010": { vimeoId: "1253473820", seconds: 32 },
  "011": { vimeoId: "1253473879", seconds: 24 },
  // The capstone page (`012_tutorial.md`) plays the one longer film, not a chapter of its own.
  "012": tutorialFilm,
};

/**
 * The film for a chapter number (`"005"`), or `undefined` when there is none.
 */
export function chapterFilm(chapterNumber: string): ChapterFilm | undefined {
  return chapterNumber ? chapterFilms[chapterNumber] : undefined;
}

/** `60` → `1:00`; the runtime as a viewer reads it. */
export function runtime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}
