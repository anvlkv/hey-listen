// Stages the captured video-guide assets into `public/manual/`.
//
// `staticFile()` only serves `public/`, while `story-assets/manual/` is the committed
// source of truth. This copies the merged manifest and every chapter's PNGs so the
// composition can be previewed and rendered.
//
// Usage: npm run stage:manual   (runs the merge first)

import { cp, mkdir, readFile, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "story-assets", "manual");
const target = join(root, "public", "manual");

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
