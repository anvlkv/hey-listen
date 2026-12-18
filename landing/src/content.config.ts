import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";

/**
 * The published manual is the repository's `docs/manual/`, not a copy. The content
 * layer reads it in place, so a chapter edited in `docs/` is what the site builds.
 *
 * The tree is locale-first — `docs/manual/{locale}/…` with identical filenames and
 * slugs — so every entry id carries its locale: `en/001-shell`, `ja/001-shell`,
 * `zh-CN/readme`. The manual is English-only by default; locales without a translated
 * tree fall back to the English entries in `src/lib/docs.ts`. `readme` becomes that
 * locale's `/docs/` index; the numbered chapters keep their order in the URL and sidebar.
 * `docs/manual/en/audio-analysis/` is a symlink to the agent skill (English-only), so its
 * pages publish under `/en/docs/audio-analysis/`.
 */
const docs = defineCollection({
  loader: glob({
    base: "../docs/manual",
    pattern: "**/*.md",
    generateId: ({ entry }) => {
      const [locale, ...rest] = entry.replace(/\.md$/, "").split("/");
      const slug = rest.join("/").replace(/_/g, "-").toLowerCase();
      return slug ? `${locale}/${slug}` : locale;
    },
  }),
});

export const collections = { docs };
