import { createMemo, createSignal, For, onCleanup, onMount } from "solid-js";

import type { AppLocale } from "../i18n/locales";
import { tl } from "../i18n/ui";

export interface DeckCard {
  id: string;
  label: string;
  caption: string;
  image: string;
  alt: string;
  /** The app panel's own background, so a contained image has no visible frame. */
  background?: string;
}

interface Props {
  cards: DeckCard[];
  /** `rail` is a tall app panel; `panel` is a wide popover or rail. */
  variant?: "rail" | "panel";
  /** The accessible name of the dot group. */
  label?: string;
  locale: AppLocale;
}

const ROTATE_MS = 4200;
const SWIPE_PX = 36;

/**
 * A small deck of app screenshots.
 *
 * The deck advances on its own; the dots and a horizontal swipe (touch or mouse)
 * let a visitor choose a card, and any manual choice restarts the rotation. There is
 * no simulated cursor and no hover behaviour — only the slides, the dots and the
 * swipe. Keyboard focus pauses the rotation so a card does not move out from under a
 * tabbing reader, and reduced motion starts on the first card with no timer.
 */
export default function ImageDeck(props: Props) {
  const [order, setOrder] = createSignal(props.cards.map((_, index) => index));
  const [paused, setPaused] = createSignal(false);

  let timer: number | undefined;
  let timerEnabled = false;
  let dragStartX: number | null = null;

  const frontIndex = () => order()[0] ?? 0;
  const front = createMemo(() => props.cards[frontIndex()]);
  const positionOf = (cardIndex: number) => Math.max(0, order().indexOf(cardIndex));

  const advance = () => {
    setOrder((current) => (current.length > 1 ? [...current.slice(1), current[0]] : current));
  };

  const previous = () => {
    setOrder((current) =>
      current.length > 1 ? [current[current.length - 1], ...current.slice(0, -1)] : current,
    );
  };

  const show = (cardIndex: number) => {
    setOrder((current) => {
      const at = current.indexOf(cardIndex);
      if (at <= 0) return current;
      return [...current.slice(at), ...current.slice(0, at)];
    });
  };

  const clearTimer = () => {
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timer = undefined;
    }
  };

  const resetTimer = () => {
    clearTimer();
    if (!timerEnabled || paused()) return;
    timer = window.setTimeout(() => {
      advance();
      resetTimer();
    }, ROTATE_MS);
  };

  const pause = () => {
    setPaused(true);
    clearTimer();
  };

  const resume = () => {
    setPaused(false);
    resetTimer();
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragStartX = event.clientX;
    (event.currentTarget as Element | null)?.setPointerCapture?.(event.pointerId);
  };

  const onPointerUp = (event: PointerEvent) => {
    const startX = dragStartX;
    dragStartX = null;
    if (startX === null) return;

    const dx = event.clientX - startX;
    if (Math.abs(dx) < SWIPE_PX) return;
    if (dx < 0) advance();
    else previous();
    resetTimer();
  };

  onMount(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timerEnabled = true;
    resetTimer();
    onCleanup(clearTimer);
  });

  return (
    <div
      class={`image-deck image-deck--${props.variant ?? "rail"}`}
      onFocusIn={pause}
      onFocusOut={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) resume();
      }}
    >
      <div
        class="image-deck__stage"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (dragStartX = null)}
      >
        <For each={props.cards}>
          {(card, index) => (
            <figure
              class={`image-card image-card--${positionOf(index())}`}
              style={card.background ? { background: card.background } : undefined}
            >
              <img
                src={card.image}
                alt={card.alt}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            </figure>
          )}
        </For>
      </div>

      <div class="image-deck__captions" aria-hidden="true">
        <For each={props.cards}>
          {(card, index) => (
            <div
              class={`image-deck__caption image-deck__caption--${
                index() === frontIndex() ? "active" : "idle"
              }`}
            >
              <strong>{card.label}</strong>
              <span>{card.caption}</span>
            </div>
          )}
        </For>
      </div>

      <div class="sr-only" aria-live="polite">
        <strong>{front()?.label}</strong> {front()?.caption}
      </div>

      <div
        class="image-deck__dots"
        role="group"
        aria-label={props.label ?? tl(props.locale, "deck.choose")}
      >
        <For each={props.cards}>
          {(card, index) => (
            <button
              type="button"
              class="image-deck__dot"
              aria-label={tl(props.locale, "deck.show", { label: card.label })}
              aria-pressed={frontIndex() === index()}
              onClick={() => {
                show(index());
                resetTimer();
              }}
            />
          )}
        </For>
      </div>
    </div>
  );
}
