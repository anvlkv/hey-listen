/**
 * Transport (M8): detach the frontend transport from the shared core.
 *
 * The E2E app is launched **once** for the whole run and reused across every spec file, so
 * the core's `Playback` keeps whatever a previous spec left loaded. On a machine **with an
 * audio output device** a *real* `preview_region` succeeds and leaves the core with a
 * cursor; on CI (no device) it rejects and the cursor stays `null`. A spec that stubs only
 * `preview_region` still receives that stale cursor from `preview_position`, and the
 * frontend poll (`audio/previewPosition.ts`) re-anchors the playhead to it ~12 Hz — so the
 * line stops advancing on its own clock and any "the playhead moved / differs from idle"
 * assertion becomes a coin flip (the Q5 flake).
 *
 * Stub **both** commands so the transport's clock, the playhead it publishes and the
 * annotation time are entirely frontend-side — exactly the boundary these specs assert
 * (the audio device itself is not under test).
 */
import { mockReturn } from "./ipc.ts";

/** Stub the core transport: no region load, and no authoritative cursor to re-anchor on. */
export async function stubPreview(): Promise<void> {
  await mockReturn("preview_region", null);
  await mockReturn("preview_position", null);
}
