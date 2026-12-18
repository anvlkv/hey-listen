/**
 * Rehype transform for the manual.
 *
 * The repository's `docs/manual/{locale}/*.md` is written to be read on GitHub: chapter
 * links end in `.md`, screenshots are `../assets/…`, and two links point back into
 * `docs/`. On the published site chapter links become relative routes (so English
 * fallback content stays under the requested locale), while screenshots and repository
 * links need the deployment base and the `/manual-assets/` route.
 *
 * The agent reference is English-only, so a translated chapter's `../en/audio-analysis/…`
 * link lands in the English tree whatever locale the page is published under.
 *
 * Screenshots keep their `../assets/…` link in the Markdown (GitHub shows the English
 * image); the site prefers `manual-assets/{locale}/…` when that capture exists and falls
 * back to the shared English asset otherwise.
 *
 * The transform also removes the first H1 so the docs layout can render the title
 * consistently with the landing.
 */

import { existsSync } from "node:fs";
import path from "node:path";

const CHAPTER_LINK = /^([0-9]{3}_[\w-]+|README)\.md(#.*)?$/i;
const DEV_LINK = /^\.\.\/development\/(.*)$/;
const ARCHIVE_LINK = /^\.\.\/archive\/(.*)$/;
/** A page inside the agent skill: `graphs.md`, `./graphs.md`, `../en/audio-analysis/graphs.md`. */
const SKILL_LINK = /^(?:\.\.\/en\/|\.\/)?(?:audio-analysis\/)?([A-Za-z][\w-]*)\.md$/i;

function stripHash(href) {
  const index = href.indexOf("#");
  return index === -1 ? { path: href, hash: "" } : { path: href.slice(0, index), hash: href.slice(index) };
}

/**
 * A chapter link may name a file that is being renamed (the README is often edited
 * before the chapter file is). Keep the link useful by falling back to the chapter
 * with the same number; if there is none, the manual index is still a valid target.
 */
function resolveChapter(stem, chapters) {
  const name = stem.toLowerCase();
  if (name === "readme") return "";
  if (chapters.includes(name)) return name.replace(/_/g, "-");

  const prefix = /^\d{3}/.exec(name)?.[0];
  const sibling = prefix
    ? chapters.find((chapter) => chapter.startsWith(`${prefix}_`))
    : undefined;
  return sibling ? sibling.replace(/_/g, "-") : null;
}

function rewriteHref(href, options) {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(href)) return href;

  const { base, repo, chapters, relativeTo } = options;
  const { path, hash } = stripHash(href);
  const chapter = CHAPTER_LINK.exec(path);
  if (chapter) {
    const slug = resolveChapter(chapter[1].replace(/\.md$/i, ""), chapters);
    // Relative chapter links stay inside whichever locale route renders the page, so
    // English fallback content has no locale baked into its navigation.
    return `${relativeTo}${slug ? `${slug}/` : ""}${hash}`;
  }

  const dev = DEV_LINK.exec(path);
  if (dev) {
    const target = dev[1] ?? "";
    return target
      ? `${repo}/blob/main/docs/development/${target}`
      : `${repo}/tree/main/docs/development`;
  }

  const archive = ARCHIVE_LINK.exec(path);
  if (archive) {
    const target = archive[1] ?? "";
    return target
      ? `${repo}/blob/main/docs/archive/${target}`
      : `${repo}/tree/main/docs/archive`;
  }

  const skill = SKILL_LINK.exec(path);
  if (skill) {
    return `${base}/en/docs/audio-analysis/${skill[1].toLowerCase()}/${hash}`;
  }

  return href;
}

function rewriteSrc(src, base, locale, assetsDir) {
  const assets = /^(?:\.\.\/|\.\/|\/)?assets\/(.+)$/.exec(src);
  if (!assets) return src;
  const file = assets[1];
  const localized =
    locale !== "en" && assetsDir && existsSync(path.join(assetsDir, locale, file));
  return `${base}/manual-assets/${localized ? `${locale}/` : ""}${file}`;
}

export function rehypeDocs(options = {}) {
  const settings = {
    base: (options.base ?? "").replace(/\/$/, ""),
    repo: options.repo ?? "",
    chapters: options.chapters ?? [],
    locales: options.locales ?? ["en", "ru", "zh-CN"],
    locale: options.locale ?? "en",
    assetsDir: options.assetsDir ?? "",
  };

  /** The locale of the Markdown file being rendered, from `docs/manual/<locale>/…`. */
  const localeOf = (file) => {
    const path = file?.path ?? file?.history?.[0] ?? "";
    return settings.locales.find((locale) => path.includes(`/manual/${locale}/`)) ?? settings.locale;
  };

  return (tree, file) => {
    const locale = localeOf(file);
    const filePath = file?.path ?? file?.history?.[0] ?? "";
    const relativeTo = /(?:^|[/\\])README\.md$/i.test(filePath) ? "./" : "../";
    let removedH1 = false;

    const walk = (parent) => {
      if (!Array.isArray(parent.children)) return;

      for (let index = 0; index < parent.children.length; index += 1) {
        const node = parent.children[index];

        if (!removedH1 && node.type === "element" && node.tagName === "h1") {
          parent.children.splice(index, 1);
          removedH1 = true;
          index -= 1;
          continue;
        }

        if (node.type === "element" && node.tagName === "a") {
          const href = node.properties?.href;
          if (typeof href === "string") {
            node.properties.href = rewriteHref(href, { ...settings, locale, relativeTo });
          }
        }

        if (node.type === "element" && node.tagName === "img") {
          const src = node.properties?.src;
          if (typeof src === "string") {
            node.properties.src = rewriteSrc(
              src,
              settings.base,
              locale,
              settings.assetsDir,
            );
          }
        }

        walk(node);
      }
    };

    walk(tree);
  };
}
