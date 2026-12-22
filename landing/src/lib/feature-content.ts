import type { AnalysisTab } from "../components/AnalysisTabs";
import type { DeckCard } from "../components/ImageDeck";
import type { AppLocale } from "../i18n/locales";
import { tl, type UiKey } from "../i18n/ui";
import { screenshotPath } from "./images";
import { SECTION_ICON_SVG } from "./section-icons";
import { link } from "./site";

/**
 * The landing's feature copy, kept out of the page so the markup stays scannable.
 *
 * Every string comes from `i18n/ui.ts` through `tl()`, so the English prose lives in the
 * catalogue and `ru`/`zh-CN` share the same keys. The ids and images are the stable
 * parts. Every image here is a captured element crop of the running app, in
 * `landing/public/images/`; none is an exported chart.
 */

const text = (locale: AppLocale, key: string) => tl(locale, key as UiKey);

type TabId = "time" | "spectral" | "pitch" | "rhythm" | "loudness" | "perception";

const TAB_IMAGES: Record<TabId, string> = {
  time: "analyzers/time.png",
  spectral: "analyzers/spectral.png",
  pitch: "analyzers/pitch.png",
  rhythm: "analyzers/rhythm.png",
  loudness: "analyzers/loudness.png",
  perception: "analyzers/perception.png",
};

export function analysisTabs(locale: AppLocale): AnalysisTab[] {
  return (Object.keys(TAB_IMAGES) as TabId[]).map((id) => ({
    id,
    label: text(locale, `tabs.${id}.label`),
    icon: SECTION_ICON_SVG[id],
    title: text(locale, `tabs.${id}.title`),
    blurb: text(locale, `tabs.${id}.blurb`),
    caveat: ["spectral", "perception"].includes(id)
      ? text(locale, `tabs.${id}.caveat`)
      : undefined,
    image: link(screenshotPath(locale, TAB_IMAGES[id])),
    alt: text(locale, `tabs.${id}.alt`),
  }));
}

type CardId = "addAudio" | "kinds" | "application" | "synth";

const SOURCE_CARDS: Record<CardId, string> = {
  addAudio: "sources/add-audio.png",
  kinds: "sources/kinds.png",
  application: "sources/application.png",
  synth: "sources/synth.png",
};

function cards(
  locale: AppLocale,
  group: "cards" | "exports",
  images: Record<string, string>,
): DeckCard[] {
  return Object.entries(images).map(([id, image]) => ({
    id,
    label: text(locale, `${group}.${id}.label`),
    caption: text(locale, `${group}.${id}.caption`),
    image: link(screenshotPath(locale, image)),
    alt: text(locale, `${group}.${id}.alt`),
  }));
}

export function sourceCards(locale: AppLocale): DeckCard[] {
  // The rail's own background, so the contained capture shows no frame edge.
  return cards(locale, "cards", SOURCE_CARDS).map((card) => ({
    ...card,
    background: "#241338",
  }));
}

/** The two export surfaces: the window's audio and the analysis result. */
export function exportCards(locale: AppLocale): DeckCard[] {
  return cards(locale, "exports", {
    audio: "export-rail.png",
    data: "export-popover.png",
  }).map((card) => ({
    ...card,
    background: card.id === "audio" ? "#241338" : "#1f0e33",
  }));
}
