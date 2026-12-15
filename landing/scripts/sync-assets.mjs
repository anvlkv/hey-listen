#!/usr/bin/env node
/**
 * Copy the screenshots the manual uses into the landing's `public/` tree.
 *
 * The manual is the source of truth and lives at `docs/manual/`; the landing is a
 * separate Astro project, so its Markdown-relative `assets/…` paths need one fixed
 * URL prefix (`/manual-assets/`). English screenshots sit at `docs/manual/assets/*.png`
 * and a locale's capture in `docs/manual/assets/{locale}/`; both are copied (keeping the
 * subdirectory) so the rehype transform can serve the localized set. Copying at build
 * time keeps a single copy of the images in the repository. `public/manual-assets/` is
 * git-ignored.
 *
 * The analyzer panels, the whole-workbench shot, the export surfaces and the source
 * rails are **captured** from the running app into `public/images/` by
 * `npm run capture:landing`; they are committed and are not part of this sync.
 */

import { copyFile, mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const LANDING = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const ROOT = path.resolve(LANDING, "..");
const DEST = path.join(LANDING, "public", "manual-assets");

await rm(DEST, { recursive: true, force: true });
await mkdir(DEST, { recursive: true });

const manualAssets = path.join(ROOT, "docs", "manual", "assets");

/** Copy every PNG under `from` to the same relative path under `to`; returns the count. */
async function copyPngs(from, to) {
  let copied = 0;
  for (const entry of await readdir(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) {
      copied += await copyPngs(source, target);
    } else if (entry.isFile() && entry.name.endsWith(".png")) {
      await mkdir(to, { recursive: true });
      await copyFile(source, target);
      copied += 1;
    }
  }
  return copied;
}

const count = await copyPngs(manualAssets, DEST);
console.log(`landing: copied ${count} manual screenshots`);
