import { Show, createSignal, onCleanup, onMount } from "solid-js";

interface Props {
  /** The Vimeo video id (the number in `vimeo.com/<id>`). */
  videoId: string;
  alt: string;
}

/**
 * The landing's opening film, embedded from Vimeo.
 *
 * Autoplay forces mute (browsers refuse audible autoplay); the player keeps its
 * controls so the visitor can turn the sound on. The frame crops the player like
 * `object-fit: cover` — see `.hero-film__player` — which is required because
 * `object-fit` does not apply to an iframe.
 *
 * The still poster overlays the iframe until the video has actually started playing
 * (`timeupdate`, since `ready` still shows the player's spinner), and the sound
 * toggle waits for the same signal. The iframe itself stays visible underneath the
 * poster: browsers will not autoplay a hidden player. The film's last frame is its
 * first, so a page-side restart on `ended` (seek to 0, then play) avoids the visible
 * re-buffer of Vimeo's own `loop=1`. Vimeo only posts an event after this page
 * subscribes to it with `addEventListener`; only `ready` is sent unprompted.
 */
export default function HeroVideo(props: Props) {
  let iframe!: HTMLIFrameElement;
  const posterSrc = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/images/hero-film.jpg`;
  const [loaded, setLoaded] = createSignal(false);
  const [muted, setMuted] = createSignal(true);

  const embedUrl = () => {
    const params = new URLSearchParams({
      autoplay: "1",
      muted: "1",
      autopause: "0",
      controls: "0",
      title: "0",
      byline: "0",
      portrait: "0",
      badge: "0",
      dnt: "1",
      player_id: "0",
      app_id: "58479",
    });
    return `https://player.vimeo.com/video/${props.videoId}?${params.toString()}`;
  };

  // The Vimeo player has no bottom control bar (`controls=0`), so sound is a small
  // page-side toggle that talks to the player over its postMessage API.
  const post = (method: string, value?: number | boolean | string) => {
    iframe?.contentWindow?.postMessage(
      JSON.stringify({ method, value }),
      "https://player.vimeo.com",
    );
  };

  const toggleSound = () => {
    const next = !muted();
    if (next) {
      post("setMuted", true);
      post("setVolume", 0);
    } else {
      post("setVolume", 1);
      post("setMuted", false);
    }
    setMuted(next);
  };

  // The film ends on the frame it started from, so restarting here is seamless where
  // Vimeo's `loop=1` visibly re-buffers between passes.
  const restart = () => {
    post("setCurrentTime", 0);
    post("play");
  };

  onMount(() => {
    let subscribed = false;

    // The iframe is server-rendered and may be ready before this island hydrates,
    // so its one-shot `ready` event can be missed. Probing with `ping` (as Vimeo's
    // own Player SDK does) answers a player that is already ready; otherwise the
    // normal `ready` event arrives after this listener is attached.
    const subscribe = () => {
      if (subscribed) return;
      subscribed = true;
      for (const name of ["play", "timeupdate", "ended", "finish"]) {
        post("addEventListener", name);
      }
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== "https://player.vimeo.com") return;
      let message: unknown = event.data;
      if (typeof message === "string") {
        try {
          message = JSON.parse(message);
        } catch {
          return;
        }
      }
      if (typeof message !== "object" || message === null) return;
      const payload = message as { event?: string; method?: string };
      if (payload.event === "ready" || payload.method === "ping") {
        subscribe();
      } else if (payload.event === "play" || payload.event === "timeupdate") {
        setLoaded(true);
      } else if (payload.event === "ended" || payload.event === "finish") {
        restart();
      }
    };

    window.addEventListener("message", onMessage);
    post("ping");
    onCleanup(() => window.removeEventListener("message", onMessage));
  });

  return (
    <figure class="hero-film">
      <div
        class="hero-film__frame"
        classList={{ "is-ready": loaded() }}
        role="group"
        aria-label="Workbench tour"
      >
        <img
          class="hero-film__poster"
          src={posterSrc}
          alt=""
          aria-hidden="true"
          decoding="async"
          fetchpriority="high"
        />
        <div class="hero-film__player">
          <iframe
            ref={iframe}
            src={embedUrl()}
            title={props.alt}
            allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
            allowfullscreen
            referrerpolicy="strict-origin-when-cross-origin"
          />
        </div>
        <Show when={loaded()}>
          <button
            type="button"
            class="hero-film__sound"
            aria-pressed={!muted()}
            onClick={toggleSound}
          >
            {muted() ? "Unmute" : "Mute"}
          </button>
        </Show>
      </div>
      <figcaption class="sr-only">{props.alt}</figcaption>
    </figure>
  );
}
