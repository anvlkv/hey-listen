/**
 * Shared analysis-graph helpers driven by `data-testid` through `browser.execute`.
 *
 * A palette button carries only its label, so clicking or reading one takes an in-page
 * pass; running through `execute` also avoids element-handle stalls in WKWebView.
 */
import { SEL } from "./selectors.ts";

/** Click one analysis-palette button whose text contains `text` (on the active tab). */
export async function clickAnalysisPaletteButton(text: string): Promise<void> {
  await browser.execute(
    (sel: string, want: string) => {
      const button = Array.from(document.querySelectorAll(sel)).find((element) =>
        (element.textContent ?? "").includes(want),
      ) as HTMLElement | undefined;
      if (!button) throw new Error(`no analysis palette button matching "${want}"`);
      button.click();
    },
    SEL.analysisPaletteBtn,
    text,
  );
}

/** The text content of every analysis-palette button. */
export async function analysisPaletteLabels(): Promise<string[]> {
  return (await browser.execute(
    (sel: string) =>
      Array.from(document.querySelectorAll(sel)).map((element) => element.textContent ?? ""),
    SEL.analysisPaletteBtn,
  )) as string[];
}

/** Click the last element matching `selector` (e.g. the newest node's action). */
export async function clickLast(selector: string): Promise<void> {
  await browser.execute((sel: string) => {
    const items = document.querySelectorAll(sel);
    const last = items[items.length - 1] as HTMLElement | undefined;
    if (!last) throw new Error(`no element matching ${sel}`);
    last.click();
  }, selector);
}
