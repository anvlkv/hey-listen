# Documentation

Three areas, one owner per question:

| Area | Question it answers | Audience |
| --- | --- | --- |
| [`manual/`](manual/en/) | How do I use the app? | Users |
| [`development/`](development/) | What are we building, and what is next? | Contributors |
| [`archive/`](archive/) | What did we decide, and why? | Reference |

## [`manual/`](manual/en/) — using Hey Listen

Chapter-by-chapter and task-oriented: every chapter is layered summary → the task →
options and keys → agent → CLI, and illustrated with element screenshots from the same
example project. Start at [`manual/en/README.md`](manual/en/README.md).

The manual ships in every supported locale with identical filenames and slugs:
`en`, `ja`, `de`, `zh-CN`, `es`, `fr`, `pt-BR`, `ko`, `ru` (see `src/lib/locales.ts`).
English is the source; every other tree is a machine translation produced with DeepL
(`status: machine-translated`). The agent reference (`audio-analysis/`, a symlink to the
packaged skill) is English-only and lives under `en/`, so translated chapters link to it
with a one-line notice. English screenshots live at `manual/assets/`; each locale can
capture its own set into `manual/assets/{locale}/`, and the published manual serves that
set when present (falling back to English).

## [`development/`](development/) — building Hey Listen

Deliberately compact: the living milestone list is
[`development/000_roadmap.md`](development/000_roadmap.md). New design notes are
written here, short and current. Superseded detail stays in the archive.

## [`archive/`](archive/) — history

Frozen, verbose, and kept for reference: architecture, ADRs, the full milestone
history, audits, and analysis references. **Do not edit archived docs** — write
the current answer in `development/` instead.
