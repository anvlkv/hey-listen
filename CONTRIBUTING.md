# Contributing to Hey Listen

Hey Listen is free and public domain. Contributions of every size are welcome: bug
reports, feature ideas, and code changes as pull requests.

## The three ways in

- **Report a problem or propose a feature** in
  [GitHub Issues](https://github.com/anvlkv/hey-listen/issues). Say what you did, what you
  expected, what happened, and the app version from **Help → About**.
- **Send a code change** as a pull request. Small fixes can go straight to a PR; open an
  issue first for anything larger or for a behaviour change.
- **Work with an AI agent or by hand.** The repository is laid out for both.

## Read the guide first

The full guideline is the manual's last chapter,
[docs/manual/013_contributing.md](docs/manual/013_contributing.md) — also published at
<https://anvlkv.github.io/hey-listen/docs/013-contributing/>. It covers setup, working with
an agent, conventions, and the exact command to run for each kind of change.

Two rules worth knowing before you start:

- [`AGENTS.md`](AGENTS.md) holds the project rules and the validation table; give it to
  your agent, or follow it yourself.
- Keep `npm run maid` green (format, lint, file size, duplication, dead code) before
  handing off.

## Tests

Behaviour changes and bug fixes must add or update the automated tests that cover them:

- vitest suites in `src/tests/` for frontend logic and pure helpers;
- Rust tests in `src-tauri/` for the core;
- the reference suite in `tests/reference/` for audio analysis maths;
- an E2E spec in `tests/e2e/specs/` for behaviour visible in the UI.

See the [manual's contributing chapter](docs/manual/en/013_contributing.md) for the exact
command to run for each kind of change. CI runs all of these suites on every pull
request.

## Sign your commits

Every commit in a pull request must carry a `Signed-off-by:` trailer certifying the
[Developer Certificate of Origin](DCO): commit with `git commit -s`. The `DCO` workflow
checks every commit in a pull request.

## Licence of contributions

Hey Listen is released under the [Unlicense](LICENSE), a public-domain dedication. By
contributing, you agree that your contribution is dedicated to the public domain on the
same terms.
