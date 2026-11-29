import { expect, it } from "vitest";
import {
  catalogEntry,
  pickText,
  sectionLabelFrom,
  type CatalogEntry,
} from "../lib/analyzerCatalog";

/**
 * The Rust catalog fallbacks (M44.B): while `analyzer_catalog()` is loading — or if it
 * fails — a label resolves to the registry's English copy, never to a blank string.
 */

const entries: CatalogEntry[] = [
  {
    id: "waveform",
    title: "Wellenform",
    description: "Signalform",
    section: "time",
    sectionLabel: "Zeitbereich",
  },
  {
    id: "levels",
    title: "Pegel",
    description: "Pegel",
    section: "time",
    sectionLabel: "Zeitbereich",
  },
];

it("falls back to English when the localised string is absent or blank", () => {
  expect(pickText("Wellenform", "Waveform")).toBe("Wellenform");
  expect(pickText(undefined, "Waveform")).toBe("Waveform");
  expect(pickText(null, "Waveform")).toBe("Waveform");
  expect(pickText("   ", "Waveform")).toBe("Waveform");
});

it("finds a tool's catalog entry by id", () => {
  expect(catalogEntry(entries, "waveform")?.title).toBe("Wellenform");
  expect(catalogEntry(entries, "missing")).toBeUndefined();
});

it("reads the section label from any entry in the section", () => {
  expect(sectionLabelFrom(entries, "time", "Time domain")).toBe("Zeitbereich");
  expect(sectionLabelFrom(entries, "pitch", "Pitch / melody")).toBe("Pitch / melody");
  expect(sectionLabelFrom([], "time", "Time domain")).toBe("Time domain");
});
