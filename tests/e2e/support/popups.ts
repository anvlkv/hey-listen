/**
 * Kobalte popups (M8): Select / Combobox triggers, their portal items, and
 * popover dismissal. Kobalte portals panels to the body, so these read the DOM
 * in-page rather than through element handles.
 */
import { click, count, waitForSelector } from "./dom.ts";

/** Close a select listbox left open by an earlier step (a stale `.pop-item` would make
 * `openSelect` believe the next select already opened). */
export async function closeSelectPopup(): Promise<void> {
  if ((await count(".pop-item")) === 0) return;
  await browser.execute(() => {
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
  });
  await browser.waitUntil(async () => (await count(".pop-item")) === 0, {
    timeout: 3_000,
    timeoutMsg: "a stale select popup did not close on Escape",
  });
}

/** Open a Kobalte Select/Combobox trigger, tolerating WebView click quirks. */
export async function openSelect(trigger: string): Promise<void> {
  await closeSelectPopup();
  await waitForSelector(trigger, `the control "${trigger}" is missing`);
  await click(trigger);
  if (await popupOpened(2_000)) return;
  // Kobalte opens its listbox on the *press*, not the click, and a programmatic
  // `el.click()` sends only a click. Press and release, then stop the moment the popup
  // appears: re-activating the trigger (a trailing `click`) can open then close it again,
  // the M3 flake, where a nested Select also left its enclosing popover dismissed.
  for (const type of ["pointerdown", "mousedown"]) {
    await dispatchOn(trigger, type);
    if (await popupOpened(800)) return;
  }
  for (const type of ["pointerup", "mouseup"]) {
    await dispatchOn(trigger, type);
    if (await popupOpened(800)) return;
  }
  await browser.waitUntil(async () => (await count(".pop-item")) > 0, {
    timeoutMsg: `the popup for "${trigger}" did not open`,
  });
}

/** Whether a listbox's `.pop-item`s are present, polling briefly (never throwing). */
async function popupOpened(timeout: number): Promise<boolean> {
  try {
    await browser.waitUntil(async () => (await count(".pop-item")) > 0, {
      timeout,
      interval: 100,
    });
    return true;
  } catch {
    return false;
  }
}

/** Dispatch one synthesized pointer/mouse event of `type` on a selector. */
async function dispatchOn(selector: string, type: string): Promise<void> {
  await browser.execute(
    (sel: string, kind: string) => {
      const target = document.querySelector(sel);
      if (!target) return;
      const event = kind.startsWith("pointer")
        ? new PointerEvent(kind, {
            bubbles: true,
            cancelable: true,
            button: 0,
            buttons: 1,
            pointerId: 1,
            pointerType: "mouse",
            isPrimary: true,
          })
        : new MouseEvent(kind, { bubbles: true, cancelable: true, button: 0, buttons: 1 });
      target.dispatchEvent(event);
    },
    selector,
    type,
  );
}

/** Click a Kobalte popup option by its label (portal items carry `.pop-item`). */
export async function pickOption(label: string): Promise<void> {
  const clicked = (await browser.execute((wanted: string) => {
    const items = Array.from(document.querySelectorAll(".pop-item"));
    for (const item of items) {
      const text = (item.textContent ?? "").replace(/✓/g, "").trim();
      if (text === wanted || text.startsWith(wanted)) {
        (item as HTMLElement).click();
        return true;
      }
    }
    return false;
  }, label)) as boolean;
  if (!clicked) throw new Error(`popup option "${label}" not found`);
}

/** Click a popover trigger, assert its panel opened, then dismiss it (by toggling). */
export async function openThenClosePopover(trigger: string): Promise<void> {
  await click(trigger);
  await browser.waitUntil(async () => (await count(".pop-panel")) > 0, {
    timeoutMsg: `popover "${trigger}" did not open`,
  });
  await dismissPopovers();
}

/**
 * Dismiss any open Kobalte popover/select (robust across WebView quirks).
 *
 * Three escalating dismissals, because each one can be swallowed in CI: the Escape
 * keydown is dispatched on the body for Kobalte's document-level listener; a **real**
 * `pointerdown` outside is what its outside-interaction layer watches (an in-page
 * `el.click()` emits only `click`, never `pointerdown`); and if the layer stack still
 * refuses, the open trigger's own toggle closes the controlled panel. U3 flaked on
 * Ubuntu with the first two alone (a popover left open for the 15 s timeout).
 */
export async function dismissPopovers(): Promise<void> {
  if ((await count(".pop-panel")) === 0) return;
  await browser.execute(() => {
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
  });
  if ((await count(".pop-panel")) > 0) {
    await browser.execute(() => {
      const target = (document.querySelector('[data-testid="region.toolbar"]') ??
        document.body) as HTMLElement;
      for (const type of ["pointerdown", "pointerup"]) {
        target.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            button: 0,
            pointerId: 1,
            pointerType: "mouse",
            isPrimary: true,
          }),
        );
      }
      target.click();
    });
  }
  if ((await count(".pop-panel")) > 0) {
    await browser.execute(() => {
      const open = document.querySelector(
        '.pop-trigger[aria-expanded="true"], [aria-expanded="true"][aria-haspopup]',
      ) as HTMLElement | null;
      open?.click();
    });
  }
  await browser.waitUntil(async () => (await count(".pop-panel")) === 0, {
    timeoutMsg: "a popover did not close",
  });
}
