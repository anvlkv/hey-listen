// Stages the captured video-guide assets into `public/manual/`.
//
// `staticFile()` only serves `public/`, while `story-assets/manual/` is the committed
// source of truth. This copies the merged manifest and every chapter's PNGs so the
// composition can be previewed and rendered.
//
// Usage: npm run stage:manual   (runs the merge first)

import { access, cp, mkdir, readFile, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "story-assets", "manual");
const target = join(root, "public", "manual");

/**
 * The app icon, used as the cover's logo. The cover draws it at 208 px, so the 32 px
 * favicon (`public/icon.png`) is not enough: take the bundle's 512 px icon, falling
 * back through the smaller sizes only when a checkout lacks `src-tauri/icons/`.
 */
const logoCandidates = [
  join(root, "..", "src-tauri", "icons", "icon.png"),
  join(root, "..", "src-tauri", "icons", "128x128@2x.png"),
  join(root, "..", "src-tauri", "icons", "128x128.png"),
  join(root, "..", "public", "icon.png"),
];

const exists = (path) => access(path).then(() => true, () => false);

let logo = logoCandidates.at(-1);
for (const candidate of logoCandidates) {
  if (await exists(candidate)) {
    logo = candidate;
    break;
  }
}

const manifest = JSON.parse(
  await readFile(join(source, "manifest.json"), "utf8"),
);

await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
await cp(join(source, "manifest.json"), join(target, "manifest.json"));

for (const chapter of manifest.chapters ?? []) {
  await cp(
    join(source, chapter.id, "shots"),
    join(target, chapter.id, "shots"),
    {
      recursive: true,
    },
  );
}

console.log(
  `[stage-manual] staged ${manifest.chapters?.length ?? 0} chapter(s) -> ${target}`,
);
