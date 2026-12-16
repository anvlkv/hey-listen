import { expect, it } from "vitest";
import { portCompletionOptions, rhaiEditorTheme } from "../lib/rhaiEditor";
import { DARK_CHART, LIGHT_CHART } from "../state/themes/chart";

it("maps the chart palette onto the editor roles", () => {
  const spec = rhaiEditorTheme(DARK_CHART);
  expect(spec["&"].color).toBe(DARK_CHART.axis);
  expect(spec["&"].backgroundColor).toBe(DARK_CHART.gridFaint);
  expect(spec[".cm-gutters"].backgroundColor).toBe(DARK_CHART.grid);
  expect(spec[".cm-scroller"].font).toBe(DARK_CHART.font);
  expect(spec[".tok-keyword"].color).toBe(DARK_CHART.series);
  expect(spec[".tok-string, .tok-string2"].color).toBe(DARK_CHART.seriesMin);
  expect(spec[".tok-number"].color).toBe(DARK_CHART.seriesMax);
  expect(spec[".cm-activeLine"].backgroundColor).toBe(DARK_CHART.surface);
  expect(spec[".tok-comment"].color).toBe(DARK_CHART.axis);
});

it("re-maps every role for a different theme", () => {
  const dark = rhaiEditorTheme(DARK_CHART);
  const light = rhaiEditorTheme(LIGHT_CHART);
  expect(light["&"].color).toBe(LIGHT_CHART.axis);
  expect(light[".tok-keyword"].color).toBe(LIGHT_CHART.series);
  expect(light["&"].backgroundColor).not.toBe(dark["&"].backgroundColor);
  expect(light[".tok-keyword"].color).not.toBe(dark[".tok-keyword"].color);
});

it("offers each declared port once as a variable completion", () => {
  const options = portCompletionOptions(["spec", "peaks", "spec", "  "]);
  expect(options.map((option) => option.label)).toEqual(["spec", "peaks"]);
  expect(options.every((option) => option.type === "variable")).toBe(true);
});

it("returns no completions when no ports are declared", () => {
  expect(portCompletionOptions([])).toEqual([]);
});
