import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import solid from "@astrojs/solid-js";

import { locales } from "./src/i18n/locales.ts";
import { rehypeDocs } from "./src/lib/rehype-docs.mjs";

import sitemap from "@astrojs/sitemap";

const REPO = "https://github.com/anvlkv/hey-listen";

// The repo root `src/lib/images.ts` resolves the localized captures from. It is a build
// define because `import.meta.url` inside a bundled SSR module points at the build
// chunk, not at the source file, so the helpers could never see `public/images/{locale}`
// or `docs/manual/assets/{locale}` at build time.
const repoRootDir = fileURLToPath(new URL("..", import.meta.url));

// The English tree is the source; every translated tree uses identical filenames.
const manualDir = fileURLToPath(new URL("../docs/manual/en", import.meta.url));
const manualAssetsDir = fileURLToPath(new URL("../docs/manual/assets", import.meta.url));
const chapters = readdirSync(manualDir)
  .filter((file) => file.endsWith(".md") && file !== "README.md")
  .map((file) => file.replace(/\.md$/, ""));

/**
 * Two builds share this source:
 *
 * - the published landing (`npm run build:landing`), served from GitHub Pages under
 *   `/hey-listen/`;
 * - the in-app manual (`npm run help`): the same docs pages with docs-only chrome,
 *   rooted at `/help/` and copied into the app bundle. `PUBLIC_HELP` is the flag the
 *   layouts (and nothing else) read.
 */
const help = process.env.LANDING_HELP === "1";

/**
 * GitHub Pages serves a project site under `/<repo>/`. Astro's `base` makes the Vite
 * asset URLs match; the rehype plugin receives the same value so links inside the
 * manual point at the same root too. The help build is served by the app's asset
 * protocol, which mounts the frontend at `/`, so its tree lives under `/help/`.
 */
const base = help ? "/help" : "/hey-listen";

export default defineConfig({
  site: "https://anvlkv.github.io",
  base,
  // The help build must not overwrite the landing the preview server serves.
  outDir: help ? "help-dist" : "dist",
  output: "static",
  compressHTML: true,
  // Every locale is prefixed, including English (`/en/`). The root page redirects.
  i18n: {
    defaultLocale: "en",
    locales: [...locales],
    routing: { prefixDefaultLocale: true },
  },
  integrations: [solid(), sitemap({
    i18n: {
      defaultLocale: "en",
      locales: locales.reduce((obj, lc) => ({
        ...obj,
        [lc]: lc
      }), {}),
    }
  })],
  vite: {
    define: { __HEY_LISTEN_REPO_ROOT__: JSON.stringify(repoRootDir) },
  },
  markdown: {
    // Astro 7 defaults to Sätteri. The manual needs the unified pipeline so relative
    // chapter links and screenshot paths can be rewritten for the deployed site.
    processor: unified({
      rehypePlugins: [[rehypeDocs, { base, repo: REPO, chapters, locales, assetsDir: manualAssetsDir }]],
    }),
    shikiConfig: { theme: "github-dark" },
  },
});
