---
slug: 013-contributing
locale: en
sourceCommit: e254eb3
status: source
---

# 013 — Contribute ideas, issues, and code

**In short.** Hey Listen is free and public domain, and contributions of every size are
welcome: a bug report, a feature idea, or a code change as a pull request. You can work
by hand or hand the work to an AI agent — the repository is laid out for both.

## Report a problem, or propose a feature

Open an [issue](https://github.com/anvlkv/hey-listen/issues). A useful report says what you
did, what you expected, what happened, and the app version from **Help → About**. A short
audio file or a `.heyl` project ([009](009_projects.md)) often explains the case faster
than words.

For a feature, describe the problem before the solution. What gets built, and the layout
constraints around it, live in the [roadmap](../development/000_roadmap.md) and the design
notes beside it, so a proposal that fits an open milestone is easier to accept.

## Send a code change

Open a [pull request](https://github.com/anvlkv/hey-listen/pulls). Small fixes — a typo, a
broken link, an obvious bug — can go straight to a PR. For anything larger, or for a change
in behaviour, open an issue first so the design can be agreed before the work.

In the PR, describe the problem, the change, and exactly what you ran. Say what you did not
validate. A UI change without a before/after screenshot is hard to review.

## Work with an agent

The repository is built to be edited by AI agents, and the maintainers work that way.

1. Give your agent [`AGENTS.md`](https://github.com/anvlkv/hey-listen/blob/main/AGENTS.md).
   It carries the project rules, the file layout, and the validation table.
2. The in-repo skills sit under
   [`.agents/skills/`](https://github.com/anvlkv/hey-listen/tree/main/.agents/skills):
   `audio-analysis` (this manual's agent layer), `i18n`, and the `remotion-*` video
   skills. The library skills listed in `AGENTS.md` — `tauri-2`, `solid-ts`, `solid-flow`,
   `solid-uplot`, `flexaudio`, `fundsp-audio`, `oxiaudio`, `symphonia`, `dockview-vanilla`,
   `astro`, `tauri-webdriver-e2e` — are installed globally.
3. A good agent follows the project's own loop: read the roadmap and the design note for
   the area, load the matching skill **before** touching that domain, make the minimal
   change, run the validation for what changed, and report the result.
4. Review what it produced as you would anyone's patch. You are responsible for what you
   send.

## Work manually

1. Fork the repository and branch from `main`.
2. Follow [000](000_install.md) to set up and build. Browser-only UI work needs only
   `npm run dev`, then `http://localhost:1420/preview.html`.
3. Make a focused change in the existing structure and style — no drive-by refactors, and
   no new dependency unless the task justifies it.
4. Validate the scope that changed, then open the PR.

## Conventions

These are enforced by CI, and summarised from `AGENTS.md`:

- **Keep the maid green.** Source files stay under 400 lines; the budget in
  [`fileSizes.json`](https://github.com/anvlkv/hey-listen/blob/main/scripts/maid-baseline/fileSizes.json)
  only ratchets down, so split a file rather than raise it.
- **No copied blocks.** A second copy means extracting a helper. The clone gate is a
  ratchet: fix the clone and lower `threshold` in
  [`.jscpd.json`](https://github.com/anvlkv/hey-listen/blob/main/.jscpd.json) in the same
  change.
- **One list, one place.** Pick the owner — an enum, a doc, a type — and have everything
  else link or import it. When two surfaces must agree, add a test instead of a comment.
- **Typed ids, not strings.** Parse an id once at the boundary, then carry the enum
  everywhere internal; never add a parallel `String`.
- **Generated files are generated.** `src/bindings/` comes from `cargo test` (ts-rs) —
  never hand-edit it, and commit the regenerated result when a boundary type changes.
- **Translate new text.** Every user-visible string follows the `i18n` skill.

## What to run before a PR

Run the narrowest command that covers the change, then stop. One command per concern — do
not re-run the same gate.

| You changed | Run |
| --- | --- |
| Frontend types or logic | `npm run typecheck`; a pure helper also gets `npm run test:unit -- src/tests/<suite>.test.ts` |
| Rust logic | `cargo check` in `src-tauri/`; add `cargo test -p <crate> <filter>` for the touched tests |
| A boundary type (IPC / project) | `cargo test` — it regenerates `src/bindings/`; commit the result |
| UI, layout, or CSS only | `npm run dev`, then `http://localhost:1420/preview.html` |
| Landing, manual pages, roadmap, acknowledgements | `npm run check:landing`; `npm run build:landing` |
| E2E-visible behaviour | `npm run test:e2e -- --spec tests/tests/e2e/specs/<file>.spec.ts` |
| Lint / format / dup / size | the matching `maid:*` script; full `npm run maid` once before handing off |

Run `npm run build` only when the bundle itself matters; a missing `dist/` blocks
`cargo check`.

## Licence of contributions

Hey Listen is released under the [Unlicense](https://github.com/anvlkv/hey-listen/blob/main/LICENSE),
a public-domain dedication. By contributing, you agree that your contribution is dedicated
to the public domain on the same terms.
