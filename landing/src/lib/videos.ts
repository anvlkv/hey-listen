/**
 * The manual's chapter films, one Vimeo upload per chapter.
 *
 * Every chapter is rendered from the `video/` Remotion project
 * (`npm run render:manual`) — see `video/README.md`. The map is keyed by the
 * chapter number, which the docs content layer keeps at the head of every
 * chapter id (`001-shell` → `001`), so `DocsLayout` needs no per-page data.
 */
export interface ChapterFilm {
  /** The number in `vimeo.com/<id>`. */
  vimeoId: string;
  /** The rendered runtime in seconds, printed beside the player. */
  seconds: number;
}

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
};

/** The film for a chapter number (`"005"`), or `undefined` when there is none. */
export function chapterFilm(chapterNumber: string): ChapterFilm | undefined {
  return chapterNumber ? chapterFilms[chapterNumber] : undefined;
}

/** `60` → `1:00`; the runtime as a viewer reads it. */
export function runtime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}
